import type {
  IAutoMovieConstructionView,
  IAutoMovieHumanBodyTree,
  IAutoMovieHumanNamedSource,
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkSectionFamily,
  IAutoMovieHumanTrunkTape,
  IAutoMovieHumanTrunkViews,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";
import { humanTrunkLegsPair } from "../trunk-legs/humanTrunkLegsPair";
import { humanTrunkLegsTrial } from "../trunk-legs/humanTrunkLegsTrial";
import { humanTrunkSectionFamilyDefine } from "../trunk-section-family/humanTrunkSectionFamilyDefine";
import { humanTrunkTapeSolve } from "../trunk-tape/humanTrunkTapeSolve";
import { HUMAN_TRUNK_VIEW_PART_NAME } from "../trunk-view-part/HUMAN_TRUNK_VIEW_PART_NAME";
import { humanTrunkViewPartDefine } from "../trunk-view-part/humanTrunkViewPartDefine";
import type { IHumanTrunkBuildMass } from "./IHumanTrunkBuildMass";
import { humanTrunkBuildMasses } from "./humanTrunkBuildMasses";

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
  const legReliefs: IAutoMovieHumanTrunkBuild.IOutput["legReliefs"] = {
    left: [],
    right: [],
  };
  function out(
    trunk: IAutoMovieConstructionView | null,
    masses: IAutoMovieHumanBodyTree.IFold[],
  ): IAutoMovieHumanTrunkBuild.IOutput {
    return {
      trunk,
      masses,
      legReliefs,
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
  const masses1: IHumanTrunkBuildMass[] = humanTrunkBuildMasses(
    firstInput,
    first.part,
    [],
    sources,
  );

  // The seat on the first base and its legs, one field over all three.
  let trunkRelief: IAutoMovieLoftRelief | null = null;
  if (input.seat !== null) {
    const seat: IAutoMovieHumanTrunkBuild.ISeat = input.seat;
    function relieve(name: string, part: IAutoMovieViewPart): IAutoMovieLoftRelief | null {
      const made: ReturnType<IAutoMovieHumanTrunkBuild.ISeat> = seat(name, part);
      if (made.success) return made.value;
      diagnostics.push({
        producer: name,
        level: 2,
        contract: "seat relief",
        detail: humanResultReason(made),
      });
      return null;
    }
    trunkRelief = relieve(`seat.${HUMAN_TRUNK_VIEW_PART_NAME}`, first.part);
    for (const side of ["left", "right"] as const) {
      const leg: IAutoMovieViewPart | null | undefined =
        firstInput.legs?.[side]?.part;
      const relief: IAutoMovieLoftRelief | null =
        leg === null || leg === undefined ? null : relieve(`seat.leg.${side}`, leg);
      if (relief !== null) legReliefs[side].push(relief);
    }
  }

  // The original-source tape-plane envelope sets the base's shoulders.
  // This is not a cut of final Boolean skin or a whole-body tape proof.
  const solved: IAutoMovieHumanTrunkViews = {
    ...input.views,
    sites: input.views.sites.map(
      (
        s: IAutoMovieHumanTrunkViews.ISite,
      ): IAutoMovieHumanTrunkViews.ISite => {
        const kind: "breast" | "seat" | null =
          s.site === "chest"
            ? "breast"
            : s.site === "buttock"
              ? "seat"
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
              .filter((m: IHumanTrunkBuildMass): boolean => m.kind === kind)
              .map(
                (m: IHumanTrunkBuildMass): IAutoMovieHumanTrunkTape.IMass => ({
                  part: m.source,
                  view: m.view,
                }),
              ),
            parentsAt:
              kind === "seat"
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
                      legReliefs,
                    )
                : undefined,
            ...(kind === "seat" && trunkRelief !== null
              ? { relief: trunkRelief }
              : {}),
            tape: kind === "breast" ? input.tapes.chest : input.tapes.hip,
          });
        diagnostics.push(...tape.diagnostics);
        return tape.shoulder === null
          ? s
          : { ...s, fullness: { type: "shoulder", shoulder: tape.shoulder } };
      },
    ),
  };
  const bare: IAutoMovieHumanSourceRealization = {
    ...humanTrunkViewPartDefine(solved, input.top, sections),
    loft: null,
  };
  diagnostics.push(...bare.diagnostics);
  if (bare.part === null || bare.view === null) {
    sources.push({ name: HUMAN_TRUNK_VIEW_PART_NAME, result: bare });
    return out(null, []);
  }
  // The legs stand on the bare base; the published trunk carries the seat.
  input = { ...input, legs: humanTrunkLegsPair(input, bare) };
  const base: IAutoMovieHumanSourceRealization = trunkRelief === null
    ? bare
    : {
        ...bare,
        part: {
          ...bare.part,
          reliefs: [...(bare.part.reliefs ?? []), trunkRelief],
        },
      };
  sources.push({ name: HUMAN_TRUNK_VIEW_PART_NAME, result: base });
  if (base.part === null || base.view === null) return out(null, []);

  // Pass 2 publishes originals and fold declarations. The actual lower
  // guide exit/host is resolved only by the later body-tree assembly.
  const folds: IAutoMovieHumanBodyTree.IFold[] = humanTrunkBuildMasses(
    input,
    bare.part,
    diagnostics,
    sources,
  ).map(
    (m: IHumanTrunkBuildMass): IAutoMovieHumanBodyTree.IFold => ({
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
