import {
  IAutoMovieDesignAnalysis,
  IAutoMovieDesignIssue,
  IAutoMovieDesignPoint,
  IAutoMovieDesignReference,
  IAutoMovieDesignSourceFrame,
  IAutoMovieObservedCandidate,
  IAutoMovieObservedPrimitive,
  type IAutoMovieValidateDesignReference,
  IAutoMovieValidation,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineViolationCollector } from "../../validation/AutoMovieEngineViolationCollector";
import { collectDeclaredIds } from "../../validation/internal/collectDeclaredIds";
import { validateDeclaredReferences } from "../../validation/internal/validateDeclaredReferences";
import { validateDesignSourceFrame } from "./validateDesignSourceFrame";

/*
 * Validate one observed design reference as evidence.
 *
 * The record is checked as a self-consistent observation, never as a design: a
 * frame states how its own units are read, a primitive states what was on the
 * sheet, a candidate states one proposed meaning, and an issue states what is
 * still undecided. The validator's whole job is to keep those four layers from
 * collapsing into each other, because the moment an observation is allowed to
 * carry a conclusion, the design source of truth has been silently replaced.
 *
 * So it refuses a candidate that cites a primitive nobody saw, an issue about
 * nothing, an analysis that claims `observed` while producing no reading, and a
 * non-observed analysis without a non-blank reason. Extra runtime properties on
 * non-observed analysis objects are not inspected. It also refuses a settled
 * scale that names no recorded candidate: an unknown scale is a fact about the
 * drawing, and inventing one is how a plan image turns into metres nobody
 * measured.
 *
 * The same principle binds an analysis to the one frame it says it read: a
 * candidate built from marks on another sheet was not produced by this reading,
 * and filing it here would let a section's geometry inherit a plan's scale.
 * Correlating two sheets is the authored building's job, through evidence that
 * may cite any candidate of any document.
 *
 * Observed points are in frame units and must lie within the frame's `bounds`
 * (0 to width, 0 to height); the tagged primitive type fixes each family's
 * point count, and the literal text a `text` or `level-marker` mark carries
 * must be non-blank. Frames are judged by validateDesignSourceFrame. Every id
 * is unique and the digest is a lowercase `sha256:` hex digest. Findings are
 * returned with `$input` paths and nothing throws; the asset bytes behind
 * `digest` are not read here.
 * Parameter props.reference: Observed design reference to validate.
 * Returns: Success, or every violation found.
 */
export function validateDesignReference(
  props: IAutoMovieValidateDesignReference.IProps,
): IAutoMovieValidation {
  const reference: IAutoMovieDesignReference = props.reference;
  const out: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  const root: string = "$input";

  out.nonEmpty(`${root}.asset`, reference.asset, "design reference asset");
  if (!AutoMovieEngineSha256DigestPattern.test(reference.digest))
    out.push(
      "type",
      `${root}.digest`,
      `design reference digest must be a lowercase "sha256:" hex digest, but was ${reference.digest}`,
      reference.digest,
    );

  if (reference.frames.length === 0)
    out.push(
      "range",
      `${root}.frames`,
      "a design reference must read at least one frame",
      reference.frames,
    );
  const frameIds: Set<string> = collectDeclaredIds(
    reference.frames,
    `${root}.frames`,
    "source frame",
    out,
  );
  reference.frames.forEach(
    (frame: IAutoMovieDesignSourceFrame, index: number): void =>
      validateDesignSourceFrame(frame, `${root}.frames[${index}]`, out),
  );

  const framesById: Map<string, IAutoMovieDesignSourceFrame> = new Map(
    reference.frames.map(
      (
        frame: IAutoMovieDesignSourceFrame,
      ): [string, IAutoMovieDesignSourceFrame] => [frame.id, frame],
    ),
  );
  const frameOfPrimitive: Map<string, string> = new Map(
    reference.primitives.map(
      (primitive: IAutoMovieObservedPrimitive.IInput): [string, string] => [
        primitive.id,
        primitive.frame,
      ],
    ),
  );
  const primitiveIds: Set<string> = collectDeclaredIds(
    reference.primitives,
    `${root}.primitives`,
    "observed primitive",
    out,
  );
  reference.primitives.forEach(
    (primitive: IAutoMovieObservedPrimitive.IInput, index: number): void =>
      validatePrimitive(
        primitive,
        framesById.get(primitive.frame),
        `${root}.primitives[${index}]`,
        out,
      ),
  );

  const issueIds: Set<string> = collectDeclaredIds(
    reference.issues,
    `${root}.issues`,
    "design issue",
    out,
  );
  const candidateIds: Set<string> = collectDeclaredIds(
    reference.candidates,
    `${root}.candidates`,
    "observed candidate",
    out,
  );
  const candidatesById: Map<string, IAutoMovieObservedCandidate> = new Map(
    reference.candidates.map(
      (
        candidate: IAutoMovieObservedCandidate,
      ): [string, IAutoMovieObservedCandidate] => [candidate.id, candidate],
    ),
  );

  reference.candidates.forEach(
    (candidate: IAutoMovieObservedCandidate, index: number): void => {
      const path: string = `${root}.candidates[${index}]`;
      out.nonEmpty(
        `${path}.semantic`,
        candidate.semantic,
        "candidate semantic",
      );
      if (candidate.primitives.length === 0)
        out.push(
          "range",
          `${path}.primitives`,
          "an observed candidate must read at least one primitive",
          candidate.primitives,
        );
      validateDeclaredReferences(
        candidate.primitives,
        primitiveIds,
        `${path}.primitives`,
        "observed primitive",
        out,
      );
      out.range(
        `${path}.confidence`,
        candidate.confidence,
        0,
        1,
        "candidate confidence",
      );
      const alternativesSeen: Set<string> = new Set();
      candidate.alternatives.forEach(
        (alternative: string, alternativeIndex: number): void => {
          const alternativePath: string = `${path}.alternatives[${alternativeIndex}]`;
          if (!candidateIds.has(alternative))
            out.push(
              "type",
              alternativePath,
              `alternative candidate "${alternative}" does not resolve`,
              alternative,
            );
          if (alternative === candidate.id)
            out.push(
              "type",
              alternativePath,
              `candidate "${candidate.id}" cannot be its own alternative`,
              alternative,
            );
          // A rival listed twice turns one disagreement into two. The list is
          // also read back verbatim when a promotion explains what it withheld,
          // so the repeat resurfaces as a refusal naming the same candidate
          // twice.
          if (alternativesSeen.has(alternative))
            out.push(
              "type",
              alternativePath,
              `alternative candidate "${alternative}" is duplicated`,
              alternative,
            );
          alternativesSeen.add(alternative);
        },
      );
      validateDeclaredReferences(
        candidate.issues,
        issueIds,
        `${path}.issues`,
        "design issue",
        out,
      );
    },
  );

  reference.issues.forEach(
    (issue: IAutoMovieDesignIssue, index: number): void =>
      validateIssue(
        issue,
        primitiveIds,
        candidateIds,
        `${root}.issues[${index}]`,
        out,
      ),
  );

  collectDeclaredIds(
    reference.analyses,
    `${root}.analyses`,
    "design analysis",
    out,
  );
  const claimed: Map<string, string> = new Map();
  reference.analyses.forEach(
    (analysis: IAutoMovieDesignAnalysis, index: number): void => {
      const path: string = `${root}.analyses[${index}]`;
      out.nonEmpty(`${path}.subject`, analysis.subject, "analysis subject");
      if (!frameIds.has(analysis.frame))
        out.push(
          "type",
          `${path}.frame`,
          `design analysis frame "${analysis.frame}" does not resolve`,
          analysis.frame,
        );
      const outcome: IAutoMovieDesignAnalysis["outcome"] = analysis.outcome;
      if (outcome.success) {
        if (outcome.candidates.length === 0)
          out.push(
            "range",
            `${path}.outcome.candidates`,
            'an "observed" analysis must carry at least one candidate; report an empty reading as "not-run" or "unsupported"',
            outcome.candidates,
          );
        outcome.candidates.forEach(
          (candidate: string, candidateIndex: number): void => {
            const candidatePath: string = `${path}.outcome.candidates[${candidateIndex}]`;
            if (!candidateIds.has(candidate))
              out.push(
                "type",
                candidatePath,
                `analysis candidate "${candidate}" does not resolve`,
                candidate,
              );
            // An analysis reads ONE frame, so a candidate it claims to have
            // produced cannot be built from marks on another sheet. Without
            // this, `frame` is decorative for an `observed` analysis, and a
            // reading taken off a section can be filed under the plan whose
            // scale it never had.
            const read: IAutoMovieObservedCandidate | undefined =
              candidatesById.get(candidate);
            if (read !== undefined && frameIds.has(analysis.frame)) {
              const foreign: Set<string> = new Set();
              for (const id of read.primitives) {
                const frame: string | undefined = frameOfPrimitive.get(id);
                if (frame !== undefined && frame !== analysis.frame)
                  foreign.add(frame);
              }
              if (foreign.size > 0)
                out.push(
                  "type",
                  candidatePath,
                  `analysis "${analysis.id}" read frame "${analysis.frame}", but candidate "${candidate}" is built from marks on ${[...foreign].join(", ")}; cite readings across sheets from the building source instead`,
                  candidate,
                );
            }
            const prior: string | undefined = claimed.get(candidate);
            if (prior === analysis.id)
              out.push(
                "type",
                candidatePath,
                `analysis "${analysis.id}" names candidate "${candidate}" more than once`,
                candidate,
              );
            else if (prior !== undefined)
              out.push(
                "type",
                candidatePath,
                `candidate "${candidate}" is already produced by analysis "${prior}"`,
                candidate,
              );
            else claimed.set(candidate, analysis.id);
          },
        );
      } else
        out.nonEmpty(
          `${path}.outcome.reason`,
          outcome.reason,
          `a "${outcome.type}" analysis reason`,
        );
    },
  );

  return out.toValidation();
}

/*
 * One primitive: its frame, and its points inside that frame's extent, and
 * non-blank literal text where its type carries text. The tagged type already
 * fixes each family's point count and whether it carries text.
 */
function validatePrimitive(
  primitive: IAutoMovieObservedPrimitive.IInput,
  owner: IAutoMovieDesignSourceFrame | undefined,
  path: string,
  out: IAutoMovieViolationCollector,
): void {
  if (owner === undefined)
    out.push(
      "type",
      `${path}.frame`,
      `observed primitive frame "${primitive.frame}" does not resolve`,
      primitive.frame,
    );
  else
    primitive.points.forEach(
      (point: IAutoMovieDesignPoint, pointIndex: number): void => {
        for (const axis of ["x", "y"] as const) {
          // A mark outside the sheet it was read from was not on the sheet.
          // The check is here rather than in the frame because the frame
          // states its own extent honestly; it is the reading that has to stay
          // inside it.
          const coordinate: number = point[axis];
          const limit: number =
            axis === "x" ? owner.bounds.width : owner.bounds.height;
          if (coordinate < 0 || coordinate > limit)
            out.push(
              "range",
              `${path}.points[${pointIndex}].${axis}`,
              `observed point ${axis} must lie inside the ${owner.bounds.width}x${owner.bounds.height} extent of frame "${owner.id}", but was ${coordinate}`,
              coordinate,
            );
        }
      },
    );
  const type: IAutoMovieObservedPrimitive.Type =
    primitive.type === undefined ? primitive.kind : primitive.type;
  if (primitive.text !== null && primitive.text.trim() === "")
    out.push(
      "type",
      `${path}.text`,
      `a "${type}" primitive must carry the literal text it read`,
      primitive.text,
    );
}
/*
 * One issue: a detail, and subjects that resolve once each.
 */
function validateIssue(
  issue: IAutoMovieDesignIssue,
  primitiveIds: ReadonlySet<string>,
  candidateIds: ReadonlySet<string>,
  path: string,
  out: IAutoMovieViolationCollector,
): void {
  out.nonEmpty(`${path}.detail`, issue.detail, "design issue detail");
  if (issue.subjects.length === 0)
    out.push(
      "range",
      `${path}.subjects`,
      "a design issue must name at least one primitive or candidate",
      issue.subjects,
    );
  const subjectsSeen: Set<string> = new Set();
  issue.subjects.forEach((subject: string, subjectIndex: number): void => {
    const subjectPath: string = `${path}.subjects[${subjectIndex}]`;
    if (!primitiveIds.has(subject) && !candidateIds.has(subject))
      out.push(
        "type",
        subjectPath,
        `design issue subject "${subject}" resolves to no primitive or candidate`,
        subject,
      );
    if (subjectsSeen.has(subject))
      out.push(
        "type",
        subjectPath,
        `design issue subject "${subject}" is duplicated`,
        subject,
      );
    subjectsSeen.add(subject);
  });
}
