import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentBlock } from "../../../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSock } from "../../../../../templates/garments/AutoMovieArchetypeSock";
import { sockTrims } from "./sockTrims";

/** A sock: the two halves of a sock block with its cuff band, guards and sites. */
export function declareSock(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeSock.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentDeclaration {
  const footless: boolean = params.style === "footless";
  const block = AutoMovieArchetypeGarmentBlock.sock({
    style: params.style,
    foot: params.foot,
    ankle: params.ankle,
    cuff: params.cuff,
    length: params.length,
    ankleHeight: params.ankleHeight,
    height: params.height,
    heel: params.heel,
    toe: params.toe,
    pouch: params.pouch,
    profile: params.profile,
    band: params.band?.height,
    allowance: params.allowance,
    segments: params.segments,
  });
  const trims = sockTrims(params, block.pieces!);
  const rim = (side: string): string => params.band ? `${side}.band` : side;
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "sock",
    name: "sock",
    density: params.density,
    fabric: params.fabric,
    spacing: params.spacing,
    figures: trims.figures,
    parts: [block, ...trims.pieces.map(AutoMovieArchetypeGarmentPiece.panel)],
    seams: trims.seams,
    overlays: trims.overlays,
    holds: [{ opening: "cuff" }],
    passages: params.passages,
    sites: [
      ...(
        [
          ["leftCuff", rim("left"), "cuff"],
          ["rightCuff", rim("right"), "cuff"],
          ...(footless ? [] : [["heel", "left", "heel"], ["toe", "left", "toe"]] as const),
        ] as const
      ).map(
        ([id, piece, run]) =>
          ({ type: "ledge", id, at: { type: "run", piece, run } }) as const,
      ),
      {
        type: "socket",
        id: "mouth",
        depth: { at: 0, plus: { [footless ? "legHeight" : "height"]: 1 } },
        at: { type: "opening", opening: "cuff" },
      },
    ],
    limits: [...limits(params), ...trims.limits],
  });
}

/** The cloth's own ranges. The block states those of the measures. */
function limits(
  params: AutoMovieArchetypeSock.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentLimit[] {
  const { density, spacing } = params;
  return [
    { path: "density", value: density, above: 0, reason: "a measure is positive" },
    ...(params.style === "footless" || spacing === undefined
      ? []
      : [{ path: "spacing", value: spacing, above: 0, reason: "a measure is positive" }]),
  ];
}
