import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionView,
  IAutoMovieHumanBodyTree,
  IAutoMovieHumanMassSource,
  IAutoMovieHumanNamedSource,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkMassPlacement,
  IAutoMovieHumanTrunkSectionFamily,
  IAutoMovieHumanTrunkTape,
  IAutoMovieHumanTrunkViews,
  IAutoMovieLoftContract,
  IAutoMovieGeometryError,
  IAutoMovieViewPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanMassPartDefine } from "../../body-anatomy/mass-part/humanMassPartDefine";
import { humanBreastConnectionCreate } from "../../chest/breast-connection/humanBreastConnectionCreate";
import { humanGlutealConnectionCreate } from "../gluteal-connection/humanGlutealConnectionCreate";
import { humanTrunkLegsPair } from "../trunk-legs/humanTrunkLegsPair";
import { humanTrunkLegsTrial } from "../trunk-legs/humanTrunkLegsTrial";
import { humanTrunkMassPlacementOf } from "../trunk-mass-placement/humanTrunkMassPlacementOf";
import { humanTrunkSectionFamilyDefine } from "../trunk-section-family/humanTrunkSectionFamilyDefine";
import { humanTrunkTapeSolve } from "../trunk-tape/humanTrunkTapeSolve";
import { HUMAN_TRUNK_VIEW_PART_GAP } from "../trunk-view-part/HUMAN_TRUNK_VIEW_PART_GAP";
import { HUMAN_TRUNK_VIEW_PART_NAME } from "../trunk-view-part/HUMAN_TRUNK_VIEW_PART_NAME";
import { humanTrunkViewPartDefine } from "../trunk-view-part/humanTrunkViewPartDefine";
import { humanResultReason } from "../../result/humanResultReason";
import { humanResultFailure } from "../../result/humanResultFailure";

/**
 * Prepare the identical two tape passes from original fields, without raw
 * lofts, a mesh or final realization.
 */
export function humanTrunkBuildDefine(
  input: IAutoMovieHumanTrunkBuild.IInput,
): IAutoMovieHumanTrunkBuild.IOutput {
  const sections: ReadonlyMap<
    string,
    IAutoMovieHumanTrunkSectionFamily.IPlane
  > = humanTrunkSectionFamilyDefine(input.views);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const sources: IAutoMovieHumanNamedSource[] = [];
  function out(
    trunk: IAutoMovieConstructionView | null,
    masses: IAutoMovieHumanBodyTree.IFold[],
  ): IAutoMovieHumanTrunkBuild.IOutput {
    return {
      trunk,
      masses,
      diagnostics,
      sources,
      sections,
    };
  }

  // Pass 1: the base with the ellipse's shoulders, the masses on it.
  const first: IAutoMovieHumanSourceRealization = {
    ...humanTrunkViewPartDefine(input.views, input.top, sections),
    loft: null,
  };
  sources.push({ name: HUMAN_TRUNK_VIEW_PART_NAME, result: first });
  if (first.part === null || first.view === null) {
    diagnostics.push(...first.diagnostics);
    return out(null, []);
  }
  const firstInput: IAutoMovieHumanTrunkBuild.IInput = {
    ...input,
    legs: humanTrunkLegsPair(input, first),
  };
  const masses1: IMass[] = masses(firstInput, first.part, [], sources);

  // The original-source tape-plane envelope sets the base's shoulders.
  // This is not a cut of final Boolean skin or a whole-body tape proof.
  const solved: IAutoMovieHumanTrunkViews = {
    ...input.views,
    sites: input.views.sites.map(
      (
        s: IAutoMovieHumanTrunkViews.ISite,
      ): IAutoMovieHumanTrunkViews.ISite => {
        const kind: "breast" | "gluteal" | null =
          s.site === "chest"
            ? "breast"
            : s.site === "buttock"
              ? "gluteal"
              : null;
        if (kind === null) return s;
        const plane: IAutoMovieHumanTrunkSectionFamily.IPlane = sections.get(
          s.site,
        )!;
        const tape: IAutoMovieHumanTrunkTape.IResult =
          humanTrunkTapeSolve({
            producer: `view.trunk ${s.site}`,
            plane,
            masses: masses1
              .filter((m: IMass): boolean => m.kind === kind)
              .map(
                (m: IMass): IAutoMovieHumanTrunkTape.IMass => ({
                  part: m.source,
                  view: m.view,
                }),
              ),
            parentsAt:
              kind === "gluteal"
                ? (
                    shoulder: number,
                  ): NonNullable<
                    IAutoMovieHumanTrunkTape.IInput["parents"]
                  > =>
                    humanTrunkLegsTrial(
                      input,
                      s,
                      shoulder,
                      sections,
                    )
                : undefined,
            tape: kind === "breast" ? input.tapes.chest : input.tapes.hip,
          });
        diagnostics.push(...tape.diagnostics);
        return tape.shoulder === null
          ? s
          : { ...s, fullness: { type: "shoulder", shoulder: tape.shoulder } };
      },
    ),
  };
  const base: IAutoMovieHumanSourceRealization = {
    ...humanTrunkViewPartDefine(solved, input.top, sections),
    loft: null,
  };
  sources.push({ name: HUMAN_TRUNK_VIEW_PART_NAME, result: base });
  diagnostics.push(...base.diagnostics);
  if (base.part === null || base.view === null) return out(null, []);
  input = { ...input, legs: humanTrunkLegsPair(input, base) };

  // Pass 2 publishes originals and fold declarations. The actual lower
  // guide exit/host is resolved only by the later body-tree assembly.
  const folds: IAutoMovieHumanBodyTree.IFold[] = masses(
    input,
    base.part,
    diagnostics,
    sources,
  ).map(
    (m: IMass): IAutoMovieHumanBodyTree.IFold => ({
      part: m.view,
      partFace: m.source.name,
      hostFace: HUMAN_TRUNK_VIEW_PART_NAME,
      search: { phase: Math.PI, from: 0, to: 1 },
      radius: m.law.fold,
      cap: m.cap,
    }),
  );
  return out(base.view, folds);
}

/**
 * Section controls and ring phases of a mass.
 */
const MASS_ORDER: number = 128;

/**
 * Both sides of every mass on a base.
 * Parameter input: The laws.
 * Parameter part: The identical original trunk source used for wall placement.
 * Parameter diagnostics: Where a failed mass is recorded; a pass that only reads
 * the masses for the tapes passes a list it drops.
 * Parameter sources: The actual source results, including failed and intermediate
 * tape-pass attempts.
 * Returns: The masses that built.
 */
function masses(
  input: IAutoMovieHumanTrunkBuild.IInput,
  part: IAutoMovieViewPart,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  sources: IAutoMovieHumanNamedSource[],
): IMass[] {
  const out: IMass[] = [];
  const pairs: [
    "breast" | "gluteal",
    IAutoMovieHumanTrunkBuild.IMassLaw | null,
  ][] = [
    ["breast", input.breast],
    ["gluteal", input.gluteal],
  ];
  for (const [kind, law] of pairs) {
    if (law === null) continue;

    // A pair whose footprints reach the median plane meets itself there:
    // the corner the two-part merge does not close.
    const clearance: number = law.target[2] - law.footprint[3];
    if (clearance <= 0) {
      diagnostics.push({
        producer: `mass.${kind}`,
        level: 3,
        contract: "pair",
        detail: `the footprint's medial edge ${law.footprint[3]} mm reaches the median plane from ${law.target[2]} mm: the pair meets itself, a corner left open`,
      });
      continue;
    }
    for (const side of ["left", "right"] as const) {
      const own: IAutoMovieHumanTrunkBuild.IMassLaw =
        side === "left" ? law : mirror(law);
      const name: string = `${kind}.${side}`;
      const placementResult: IAutoMovieResult<
        IAutoMovieHumanTrunkMassPlacement.IPlacement,
        IAutoMovieGeometryError,
        null,
      > =
        humanTrunkMassPlacementOf(part, own.target, kind === "breast" ? 1 : -1);
      if (!placementResult.success) {
        const failed: IAutoMovieHumanSourceRealization = {
          part: null,
          loft: null,
          view: null,
          diagnostics: [
            {
              producer: `mass.${name}`,
              level: 3,
              contract: "source placement",
              detail: humanResultReason(placementResult),
            },
          ],
        };
        sources.push({ name, result: failed });
        diagnostics.push(...failed.diagnostics);
        continue;
      }
      const leg: IAutoMovieHumanSourceDefinition | undefined =
        input.legs?.[side];
      const placement: IAutoMovieHumanTrunkMassPlacement.IPlacement =
        placementResult.value;
      const connectionResult: IAutoMovieResult<
        IAutoMovieHumanMassSource.IConnection,
        IAutoMovieGeometryError,
        null,
      > =
        kind === "breast"
          ? humanBreastConnectionCreate({
              trunk: part,
              target: own.target,
              footprint: own.footprint,
              shoulder: own.shoulder,
              lateral: side === "left" ? 1 : -1,
            })
          : leg?.part !== null && leg?.part !== undefined && leg.view !== null
            ? humanGlutealConnectionCreate({
                trunk: part,
                leg: { part: leg.part, view: leg.view },
                target: own.target,
                footprint: own.footprint,
                shoulder: own.shoulder,
                lateral: side === "left" ? 1 : -1,
              })
            : humanResultFailure(
                "Gluteal contact requires the identical successful same-leg original",
                "$input.leg", { side, available: leg !== undefined },
                "the admitted original for the same leg", "construction",
              );
      if (!connectionResult.success) {
        const failed: IAutoMovieHumanSourceRealization = {
          part: null,
          loft: null,
          view: null,
          diagnostics: [
            {
              producer: `mass.${name}`,
              level: 3,
              contract: "parent contact",
              detail: humanResultReason(connectionResult),
            },
          ],
        };
        sources.push({ name, result: failed });
        diagnostics.push(...failed.diagnostics);
        continue;
      }
      const connection: IAutoMovieHumanMassSource.IConnection =
        connectionResult.value;
      const parent: (typeof connection.parent.sources)[number] | undefined =
        connection.parent.sources.find(
          (source: (typeof connection.parent.sources)[number]): boolean =>
            source.part === part,
        );
      if (parent === undefined)
        throw new Error(
          "A mass connection lost its identical original trunk field",
        );
      const built: IAutoMovieHumanSourceRealization = {
        ...humanMassPartDefine({
          name,
          connection,
          originalSource: { part, source: parent.source, orientation: 1 },
          centre: placement.centre,
          sourceFrame: { origin: connection.wall, normal: connection.normal },
          up: own.up,
          lateral: [0, 0, side === "left" ? 1 : -1],
          footprint: own.footprint,
          amplitude: connection.amplitude,
          profile: own.profile,
          shoulder: own.shoulder,
          order: MASS_ORDER,
          samples: MASS_ORDER,
          gap: HUMAN_TRUNK_VIEW_PART_GAP,
        }),
        loft: null,
      };
      sources.push({ name, result: built });
      diagnostics.push(...built.diagnostics);
      if (built.part === null) continue;
      if (built.view === null) continue;
      out.push({
        kind,
        law: own,
        source: built.part,
        view: built.view,
        cap: Math.min(Math.min(...own.footprint) / 2, clearance),
      });
    }
  }
  return out;
}

/**
 * A left law on the right side (J6): the target and up reflected in the
 * median plane; the edges keep their lateral and medial naming.
 * Parameter law: The left side's law.
 * Returns: The right side's.
 */
function mirror(
  law: IAutoMovieHumanTrunkBuild.IMassLaw,
): IAutoMovieHumanTrunkBuild.IMassLaw {
  function flip(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [p[0], p[1], -p[2]];
  }
  return { ...law, target: flip(law.target), up: flip(law.up) };
}

/**
 * A built mass.
 */
interface IMass {
  /**
   * Which pair it belongs to.
   */
  kind: "breast" | "gluteal";

  /**
   * Its law, this side's.
   */
  law: IAutoMovieHumanTrunkBuild.IMassLaw;

  /**
   * Identical original view part, used by source tape cuts.
   */
  source: IAutoMovieViewPart;

  /**
   * Its view node.
   */
  view: IAutoMovieConstructionView;

  /**
   * The fold's width cap, mm.
   */
  cap: number;
}
