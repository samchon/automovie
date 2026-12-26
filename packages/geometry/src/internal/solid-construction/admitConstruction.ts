import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionSource,
  IAutoMovieConstructionSplit,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { createConstructionLoft } from "../construction-profile/createConstructionLoft";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IAdmitConstructionNames } from "./IAdmitConstructionNames";
import type { IConstructionSourceSlot } from "./IConstructionSourceSlot";
import { admitConstructionUnion } from "./admitConstructionUnion";
import { hypotBinary64 } from "../binary64/binary64Operations";

export function admitConstruction(
  root: IAutoMovieConstructionNode,
  sources?: ReadonlyMap<IAutoMovieConstructionSource, IConstructionSourceSlot>,
): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  const seen: Set<string> = new Set();
  // Re-entering an identical node can form a cycle. A distinct declaration
  // with a repeated label still has independent descendants to inspect.
  const visited: Set<IAutoMovieConstructionNode> = new Set();
  function invalid(reason: string, value: unknown = root.name): void {
    errors.push(...refuseGeometry("construction", reason, {
      path: "$input.root",
      value,
    }).errors);
  }
  function positive(value: number): boolean {
    return value > 0;
  }
  /** An invalid branch cannot supply names to dependent reference checks. */
  function check(
    node: IAutoMovieConstructionNode,
  ): IAdmitConstructionNames | null {
    const start: number = errors.length;
    const name: string = node.name;
    if (seen.has(name)) {
      invalid(
        `realizeAutoMovieConstruction: the name ${name} is used twice`,
        name,
      );
      if (visited.has(node)) return null;
    }
    visited.add(node);
    seen.add(name);
    function need(set: Set<string>, face: string, what: string): void {
      if (!set.has(face))
        invalid(
          `realizeAutoMovieConstruction: ${name}'s ${what} ${face} is not a face of its subtree`,
          face,
        );
    }
    const { type } = node;
    switch (type) {
      case "view":
      case "source": {
        const slot: IConstructionSourceSlot | undefined = sources !== undefined && type === "source"
          ? sources.get(node)
          : undefined;
        if (errors.length !== start) return null;
        if (slot !== undefined) slot.declared = true;
        return { views: new Set([name]), faces: new Set([name]) };
      }
      case "loft": {
        const source: ReturnType<typeof createConstructionLoft> =
          createConstructionLoft(node);
        if (!source.success) {
          errors.push(...source.errors);
          return null;
        }
        const faces: Set<string> = new Set();
        for (const id of source.value.curves.keys()) {
          const face: string = name + "/" + id;
          seen.add(face);
          faces.add(face);
        }
        return { views: new Set(), faces };
      }
      case "profile": {
        const faces: Set<string> = new Set();
        for (const loop of node.loops)
          for (const piece of loop.pieces) {
            const face: string = name + "/" + piece.id;
            if (seen.has(face))
              invalid(
                "realizeAutoMovieConstruction: the name " +
                  face +
                  " is used twice",
                face,
              );
            seen.add(face);
            faces.add(face);
          }
        return errors.length === start ? { views: new Set(), faces } : null;
      }
      case "join": {
        const host: IAdmitConstructionNames | null = check(node.host);
        const part: IAdmitConstructionNames | null = check(node.part);
        if (part !== null) need(part.views, node.seed.partFace, "part face");
        if (host !== null) need(host.faces, node.seed.hostFace, "host face");
        if (node.fair !== undefined && !positive(node.fair))
          invalid(
            `realizeAutoMovieConstruction: ${name}'s fair ${node.fair} m is not positive`,
          );
        if ((node.parameter === undefined) === (node.loop === undefined))
          invalid(
            `realizeAutoMovieConstruction: ${name} needs either a parameter for its traced contact or a loop`,
          );
        if (node.clamp !== undefined && !(node.clamp > 0 && node.clamp < 1))
          invalid(
            `realizeAutoMovieConstruction: ${name}'s clamp ${node.clamp} is not a share between 0 and 1`,
          );
        if (node.interiorGuide !== undefined) {
          const { direction, chordShare } = node.interiorGuide;
          const length: number = hypotBinary64(
            direction[0],
            direction[1],
            direction[2],
          );
          // Own direction norm can overflow binary64 on huge components.
          if (
            node.kind !== "merge" ||
            node.parameter?.type !== "arc" ||
            length <= 0 ||
            length === Infinity ||
            !positive(chordShare)
          )
            invalid(
              `realizeAutoMovieConstruction: ${name}'s interior guide requires an arclength merge, a finite nonzero direction and a positive chord share`,
            );
        }

        if (
          node.contactPort !== undefined &&
          (node.kind !== "merge" ||
            node.parameter?.type !== "arc" ||
            node.loop !== undefined ||
            node.continuity.part !== "curvature" ||
            node.continuity.host !== "curvature" ||
            !positive(node.contactPort))
        )
          invalid(
            `realizeAutoMovieConstruction: ${name}'s contact port requires a traced arclength merge that keeps both curvatures and a positive clearance`,
          );

        // A mixed join's declared loop and each fold's reach (`IAutoMovieConstructionJoin.loop`, `IAutoMovieConstructionFoldWidth.reach`).
        const loop: typeof node.loop = node.loop;
        const sourceShape: boolean = loop?.shapeSampling === "source";
        if (
          loop !== undefined &&
          (!positive(loop.semi.stationMetres) ||
            !positive(loop.semi.phaseRadians) ||
            loop.semi.phaseRadians >= Math.PI ||
            (loop.shape !== undefined &&
              ((sourceShape
                ? loop.shape.length < 3
                : loop.shape.length !== node.count) ||
                loop.shape.some((share: number): boolean => !positive(share)))))
        )
          invalid(
            sourceShape
              ? `realizeAutoMovieConstruction: ${name}'s loop needs a centre, positive semi-axes with the phase one under pi, a sense of 1 or -1 and, when source-shaped, at least 3 positive shares`
              : `realizeAutoMovieConstruction: ${name}'s loop needs a centre, positive semi-axes with the phase one under pi, a sense of 1 or -1 and, when shaped, ${node.count} positive shares`,
          );
        if (loop?.bend !== undefined)
          invalid(
            `realizeAutoMovieConstruction: ${name}'s loop is bent, which only a port admits`,
          );
        for (const width of [node.partWidth, node.hostWidth])
          if (
            width.type === "fold" &&
            width.reach !== undefined &&
            !positive(width.reach)
          )
            invalid(
              `realizeAutoMovieConstruction: ${name}'s fold reach ${width.reach} m is not positive`,
            );
        if (host === null || part === null || errors.length !== start)
          return null;
        return {
          views: admitConstructionUnion(host.views, part.views),
          faces: admitConstructionUnion(
            admitConstructionUnion(host.faces, part.faces),
            new Set([name]),
          ),
        };
      }
      case "continue": {
        const host: IAdmitConstructionNames | null = check(node.host);
        const part: IAdmitConstructionNames | null = check(node.part);
        if (host !== null) need(host.views, node.hostFace, "host face");
        if (part !== null) need(part.views, node.partFace, "part face");
        const band: typeof node.band = node.band;
        if (
          band !== undefined &&
          (!positive(band.rail) ||
            !Number.isSafeInteger(band.count) || band.count < 8 ||
            band.count % 4 !== 0 ||
            !Number.isSafeInteger(band.rows) || band.rows < 1)
        )
          invalid(
            `realizeAutoMovieConstruction: ${name}'s band (rail ${band.rail} m, ${band.count} columns, ${band.rows} rows) is out of range`,
          );
        if (host === null || part === null || errors.length !== start)
          return null;
        return {
          views: admitConstructionUnion(host.views, part.views),
          faces:
            band === undefined
              ? admitConstructionUnion(host.faces, part.faces)
              : admitConstructionUnion(admitConstructionUnion(host.faces, part.faces), new Set([name])),
        };
      }
      case "split": {
        /** Refuse a split field outside its declared range, naming it. */
        function refuse(what: string): void {
          invalid(`realizeAutoMovieConstruction: ${name}'s ${what}`, name);
        }
        const host: IAdmitConstructionNames | null = check(node.host);
        if (host !== null) need(host.views, node.hostFace, "host face");
        // A composed end derives every seam's phases from its children (`IAutoMovieConstructionSplit.ICompose`), so the authored
        // ones are not read and not admitted; its plane and rounding are.
        const composed: boolean = node.compose !== undefined;
        /** Refuse a declared plane that has no normal, naming its holder. */
        function flat(
          plane: IAutoMovieConstructionSplit.IPlane,
          what: string,
        ): void {
          const normalLength: number = hypotBinary64(
            plane.normal[0],
            plane.normal[1],
            plane.normal[2],
          );
          // Own normal length can overflow binary64 on huge components.
          if (normalLength <= 0 || normalLength === Infinity)
            refuse(
              `${what} plane (point [${plane.point.join(", ")}] m, normal [${plane.normal.join(", ")}]) has no nonzero normal`,
            );
        }
        const hostCut: typeof node.hostCut = node.hostCut;
        if (hostCut !== undefined && "plane" in hostCut) {
          flat(hostCut.plane, "host cut");
        } else if (hostCut !== undefined) {
          if (!positive(hostCut.riseMetres))
            refuse(`host arch rise ${hostCut.riseMetres} m is not positive`);
          if (!Number.isSafeInteger(hostCut.power) || hostCut.power < 2)
            refuse(
              `host arch power ${hostCut.power} is not an integer of at least 2`,
            );
        }
        if (node.compose !== undefined) {
          flat(node.compose.plane, "compose");
          if (node.compose.round !== undefined && !positive(node.compose.round))
            refuse(`compose round ${node.compose.round} m is not positive`);
        }
        let inner: IAutoMovieConstructionSplit.ISeamPhases | undefined;
        if (!composed) {
          inner = node.seam;
          const { startPhaseRad: a, endPhaseRad: b } = inner;
          if (a >= b || b >= a + 2 * Math.PI)
            refuse(`seam [${a}, ${b}] is not a < b < a + 2 pi`);
        }
        if (
          !Number.isSafeInteger(node.count) ||
          node.count < 8 ||
          node.count % 4 !== 0
        )
          refuse(`count ${node.count} is not a multiple of 4 of at least 8`);
        if (!Number.isSafeInteger(node.rows) || node.rows < 1)
          refuse(`rows ${node.rows} is not a positive integer`);
        // A curved seam is parameterized by its own length, so its knots
        // need not advance along the chord; each stands off the one before
        // (the seam's first end the origin) at no negative `along`. Whether
        // they stay within the chord's length needs the host, so the
        // realization refuses a knot beyond it.
        function admit(
          profile: IAutoMovieConstructionSplit.IProfile | undefined,
        ): void {
          if (profile === undefined) return;
          // A composed end derives each seam's valley and plane from its children, so authored knots or a heading would be a second
          // definition of the same curve; the profile then carries only the ribbons' corner, reach, square and fair.
          if (composed && profile.knots.length !== 0)
            refuse(
              "profile knots conflict with compose, which derives the seam's valley from the children",
            );
          if (composed && profile.heading !== undefined)
            refuse(
              "profile heading conflicts with compose, which derives the seam's plane from the children",
            );
          if (!composed && profile.knots.length === 0)
            refuse("profile has no knot");
          let previous: [number, number] = [0, 0];
          for (const { alongM: along, depthM: depth } of profile.knots) {
            if (along < 0 || (along === previous[0] && depth === previous[1]))
              refuse(
                `profile knot [${along}, ${depth}] m has a negative along or repeats the knot before`,
              );
            previous = [along, depth];
          }
          if (!positive(profile.corner) || profile.corner >= Math.PI / 2)
            refuse(
              `profile corner ${profile.corner} rad is not in (0, pi / 2)`,
            );
          if (
            profile.reach !== undefined &&
            (!positive(profile.reach) || profile.reach > 1)
          )
            refuse(`profile reach ${profile.reach} is not in (0, 1]`);
          if (
            profile.fair !== undefined &&
            (
              typeof profile.fair === "number" ? [profile.fair] : profile.fair
            ).some((share: number): boolean => !positive(share) || share > 1)
          )
            refuse(
              `profile fair ${JSON.stringify(profile.fair)} is not in (0, 1]`,
            );
          const heading: [number, number, number] | undefined =
            profile.heading;
          if (heading !== undefined) {
            const headingLength: number = hypotBinary64(
              heading[0],
              heading[1],
              heading[2],
            );
            // Own heading norm can overflow binary64 on huge components.
            if (headingLength <= 0 || headingLength === Infinity)
              refuse(
                `profile heading [${heading.join(", ")}] is not a nonzero direction`,
              );
          }
        }
        admit(node.profile);
        // Further seams each enclose the one before, and the children are one
        // more than the seams.
        for (const outer of node.outer ?? []) {
          if (inner !== undefined) {
            const { startPhaseRad: oa, endPhaseRad: ob } = outer.seam;
            if (
              oa >= inner.startPhaseRad ||
                ob <= inner.endPhaseRad ||
                ob >= oa + 2 * Math.PI
            )
              refuse(
                `outer seam [${oa}, ${ob}] does not enclose [${inner.startPhaseRad}, ${inner.endPhaseRad}] within one turn`,
              );
            inner = outer.seam;
          }
          admit(outer.profile);
        }
        if (node.children.length !== 2 + (node.outer ?? []).length)
          refuse(
            `${node.children.length} children for ${1 + (node.outer ?? []).length} seams`,
          );
        for (const child of node.children) {
          const part: IAdmitConstructionNames | null = check(child.part);
          if (part !== null) need(part.views, child.partFace, "part face");
          if (!positive(child.rail))
            refuse(
              `rail ${child.rail} m of ${child.partFace} is not positive`,
            );
          if (child.cut !== undefined) {
            if (child.cut.planes.length === 0)
              refuse(`cut of ${child.partFace} has no plane`);
            for (const plane of child.cut.planes) {
              flat(plane, `cut of ${child.partFace}'s`);
            }
            if (child.cut.round !== undefined && !positive(child.cut.round))
              refuse(
                `cut round ${child.cut.round} m of ${child.partFace} is not positive`,
              );
          }
          const crease: typeof child.crease = child.crease;
          if (
            crease !== undefined &&
            (crease.start > crease.end ||
              crease.end >= crease.start + 2 * Math.PI ||
              !positive(crease.transition))
          )
            refuse(
              `crease of ${child.band} is not start <= end < start + 2 pi with a positive transition`,
            );
          if (seen.has(child.band))
            invalid(
              `realizeAutoMovieConstruction: the name ${child.band} is used twice`,
              child.band,
            );
          seen.add(child.band);
          if (host !== null && part !== null && errors.length === start) {
            host.views = admitConstructionUnion(host.views, part.views);
            host.faces = admitConstructionUnion(host.faces, part.faces);
            host.faces.add(child.band);
          }
        }
        return errors.length === start ? host : null;
      }
      case "port": {
        const host: IAdmitConstructionNames | null = check(node.host);
        const part: IAdmitConstructionNames | null = check(node.part);
        if (host !== null) need(host.views, node.hostFace, "host face");
        if (part !== null) need(part.views, node.partFace, "part face");
        const semi: typeof node.loop.semi = node.loop.semi;
        if (
          !positive(semi.stationMetres) ||
          !positive(semi.phaseRadians) ||
          semi.phaseRadians >= Math.PI
        )
          invalid(
            `realizeAutoMovieConstruction: ${name}'s port curve is not a chart ellipse with positive semi-axes, the phase one under pi`,
          );
        if (
          !Number.isSafeInteger(node.count) ||
          node.count < 8 ||
          node.count % 4 !== 0
        )
          invalid(
            `realizeAutoMovieConstruction: ${name}'s count ${node.count} is not a multiple of 4 of at least 8`,
          );
        if (!Number.isSafeInteger(node.rows) || node.rows < 1)
          invalid(
            `realizeAutoMovieConstruction: ${name}'s rows ${node.rows} is not a positive integer`,
          );
        if (!positive(node.rail))
          invalid(
            `realizeAutoMovieConstruction: ${name}'s rail ${node.rail} m is not positive`,
          );
        if (
          node.rails !== undefined &&
          (node.rails.length < 3 ||
            node.rails.some((x: number): boolean => !positive(x)))
        )
          invalid(
            `realizeAutoMovieConstruction: ${name}'s rails are not at least 3 positive distances`,
          );
        if (
          node.collar !== undefined &&
          (node.collar.length === 0 ||
            node.collar.some(
              (x: number, k: number): boolean =>
                !positive(x) || (k !== 0 && x <= node.collar![k - 1]!),
            ))
        )
          invalid(
            `realizeAutoMovieConstruction: ${name}'s collar is not at least one increasing positive distance`,
          );
        for (const profile of node.profiles ?? []) {
          const disordered: boolean =
            profile.knots.length === 0 ||
            profile.knots.some(
              ([t]: [number, number], k: number): boolean =>
                !positive(t) || t >= 1 || (k !== 0 && t <= profile.knots[k - 1]![0]),
            );
          const unwindowed: boolean =
            profile.start > profile.end ||
            profile.end >= profile.start + 2 * Math.PI ||
            !positive(profile.transition);
          if (disordered)
            invalid(
              `realizeAutoMovieConstruction: ${name}'s profile knots are not increasing shares in (0, 1) with depths`,
            );
          if (unwindowed)
            invalid(
              `realizeAutoMovieConstruction: ${name}'s profile window is not start <= end < start + 2 pi with a positive transition`,
            );
        }
        const shape: number[] | undefined = node.loop.shape;
        const sourceShape: boolean = node.loop.shapeSampling === "source";
        if (
          shape !== undefined &&
          ((sourceShape ? shape.length < 3 : shape.length !== node.count) ||
            shape.some((x: number): boolean => !positive(x)))
        )
          invalid(
            sourceShape
              ? `realizeAutoMovieConstruction: ${name}'s loop source shape is not at least 3 positive shares`
              : `realizeAutoMovieConstruction: ${name}'s loop shape is not ${node.count} positive shares, one per column`,
          );
        const bend: number[] | undefined = node.loop.bend;
        if (bend !== undefined && bend.length < 2)
          invalid(
            `realizeAutoMovieConstruction: ${name}'s loop bend is not at least 2 finite station offsets`,
          );
        const crease: readonly number[] | undefined = node.crease;
        if (crease !== undefined) {
          const creaseLength: number = hypotBinary64(
            crease[0]!,
            crease[1]!,
            crease[2]!,
          );
          // Own crease direction norm can overflow binary64 on huge components.
          if (creaseLength <= 0 || creaseLength === Infinity)
            invalid(
              `realizeAutoMovieConstruction: ${name}'s crease is not a finite direction of positive length`,
            );
        }
        if (seen.has(node.band))
          invalid(
            `realizeAutoMovieConstruction: the name ${node.band} is used twice`,
            node.band,
          );
        seen.add(node.band);
        if (host === null || part === null || errors.length !== start)
          return null;
        return {
          views: admitConstructionUnion(host.views, part.views),
          faces: admitConstructionUnion(
            admitConstructionUnion(host.faces, part.faces),
            new Set([node.band]),
          ),
        };
      }
      case "patch": {
        const parts: (IAdmitConstructionNames | null)[] = node.parts.map(check);
        if (!positive(node.deviation))
          invalid(
            `realizeAutoMovieConstruction: ${name}'s deviation ${node.deviation} m is not positive`,
          );
        const faces: Set<string> = new Set();
        const views: Set<string> = new Set();
        for (const part of parts) {
          for (const face of part?.faces ?? []) faces.add(face);
          for (const view of part?.views ?? []) views.add(view);
        }
        if (!parts.includes(null))
          for (const { face } of node.boundaries)
            need(faces, face, "boundary's face");
        return errors.length === start ? { views, faces } : null;
      }
      case "trim": {
        const host: IAdmitConstructionNames | null = check(node.host);
        if (host !== null) need(host.faces, node.face, "face");
        return errors.length === start ? host : null;
      }
      default:
        invalid(
          `realizeAutoMovieConstruction: ${name} has an unsupported construction type`,
          type,
        );
        return null;
    }
  }
  check(root);
  return errors.length === 0
    ? { success: true, value: null }
    : { success: false, value: null, errors };
}
