import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { GLOVE_COLORS } from "../wearable-geometry/GLOVE_COLORS";
import { GLOVE_REFERENCE } from "../wearable-geometry/GLOVE_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

const DEFAULT_STALLS: Readonly<
  Record<AutoMovieArchetypeGlove.Kind, readonly AutoMovieArchetypeGlove.IStall[]>
> = {
  fielder: [
    { id: "index", length: "length" },
    { id: "middle", length: "middleLength" },
    { id: "ring", length: "ringLength" },
    { id: "little", length: "littleLength" },
  ],
  catcher: [{ id: "mitt", length: "length" }],
};

/**
 * A baseball fielder's glove or catcher's mitt lying open on its back, wrist at `-Z`, fingers
 * toward `+Z`, palm facing up, with a hinged thumb and web (`fold`).
 */
export function declareGlovePart(
  input: AutoMovieArchetypeGlove.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeGlove.Kind = input.kind ?? "fielder";
  const ref = GLOVE_REFERENCE[kind];
  const stalls = input.stalls ?? DEFAULT_STALLS[kind];
  const side: 1 | -1 = input.hand === "right" ? -1 : 1;
  const webStraps: number = input.webStraps ?? 5;
  const colors = { ...GLOVE_COLORS, ...input.colors };

  const length: Measure = input.length ?? ref.length!;
  const width: Measure = input.width ?? (kind === "catcher" ? 0.18 : ref.width!);
  const thickness: Measure = input.thickness ?? (kind === "catcher" ? 0.09 : 0.07);
  const massKg: Measure = input.massKg ?? (kind === "catcher" ? 0.8 : 0.6);
  const wall: Measure = input.leather ?? ref.leather!;
  const root: Measure = input.fingerRoot ?? ref.fingerRoot!;
  const heel: Measure = input.heelLength ?? ref.heelLength!;
  const tip: Measure = input.tipLength ?? ref.tipLength!;
  const tipShare: Measure = input.tipShare ?? ref.tipShare!;
  const corner: Measure = input.corner ?? ref.corner!;
  const thumbLength: Measure = input.thumbLength ?? ref.thumbLength!;
  const thumbWidth: Measure = input.thumbWidth ?? ref.thumbWidth!;
  const webTop: Measure = input.webTop ?? ref.webTop!;
  const webBottom: Measure = input.webBottom ?? ref.webBottom!;
  const webDepth: Measure = input.webDepth ?? ref.webDepth!;
  const webThickness: Measure = input.webThickness ?? ref.webThickness!;
  const webGap: Measure = input.webGap ?? ref.webGap!;
  const strap: Measure = input.strapWidth ?? ref.strapWidth!;
  const backOpening: Measure = input.backOpening ?? ref.backOpening!;
  const pocketWidth: Measure = input.pocketWidth ?? M.times(0.5, width);
  const pocketLength: Measure = input.pocketLength ?? M.times(1 / 3, length);
  const foldAngle: Measure = input.foldAngle ?? ref.foldAngle!;

  const layer: Measure = M.times(0.5, thickness);
  const edge: Measure = M.times(0.5, width);
  const middle: Measure = M.times(0.5, layer);
  const room: Measure = M.less(layer, M.times(2, wall));
  const upper: Measure = M.less(layer, M.times(0.5, wall));
  const lower: Measure = M.times(0.5, wall);
  const back: Measure = M.plus(strap, backOpening);
  const base: Measure = M.plus(webBottom, thumbWidth);
  const ahead = (reach: Measure): Measure => M.less(reach, M.times(0.5, length));

  const palmSolids: Record<string, IStandingBodies.Solid> = {
    glove: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: root },
      at: [0, upper, ahead(M.times(0.5, root))],
      drawing: dressOf(SPORT_DRESSES.glove, "glove"),
    },
    back: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: M.less(root, back) },
      at: [0, lower, ahead(M.times(0.5, M.plus(root, back)))],
      drawing: dressOf(SPORT_DRESSES.glove, "back"),
    },
    strap: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: strap },
      at: [0, lower, ahead(M.times(0.5, strap))],
      drawing: dressOf(SPORT_DRESSES.glove, "strap"),
    },
    outerEdge: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: wall, height: room, depth: root },
      at: [M.times(side, M.less(lower, edge)), middle, ahead(M.times(0.5, root))],
      drawing: dressOf(SPORT_DRESSES.glove, "outerEdge"),
    },
    innerEdge: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: wall, height: room, depth: M.less(root, heel) },
      at: [M.times(side, M.less(edge, lower)), middle, ahead(M.times(0.5, M.plus(root, heel)))],
      drawing: dressOf(SPORT_DRESSES.glove, "innerEdge"),
    },
  };

  const stallLen = (key: AutoMovieArchetypeGlove.IStall["length"]): Measure => {
    if (key === "length") return length;
    return input[key] ?? (ref as Readonly<Record<string, number>>)[key] ?? length;
  };

  const addStall = (
    target: Record<string, IStandingBodies.Solid>,
    id: string,
    across: Measure,
    run: Measure,
    at: IStandingBodies.Point,
    turn: IStandingBodies.Turn,
  ): void => {
    const half: Measure = M.times(0.5, across);
    const inH: Measure = M.less(middle, wall);
    const inW: Measure = M.less(half, wall);
    target[id] = {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        closed: true,
        outer: [
          chamferedSection<string>("xz", 0, middle, half, corner),
          chamferedSection<string>("xz", run, middle, half, corner),
        ],
        inner: [
          chamferedSection<string>("xz", 0, inH, inW, corner),
          chamferedSection<string>("xz", run, inH, inW, corner),
        ],
      },
      at,
      turn,
    };
    target[`${id}Tip`] = {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [
          chamferedSection<string>("xz", run, middle, half, corner),
          chamferedSection<string>(
            "xz",
            M.plus(run, tip),
            M.times(tipShare, middle),
            M.times(tipShare, half),
            M.times(tipShare, corner),
          ),
        ],
      },
      at,
      turn,
    };
  };

  stalls.forEach((stall, index) => {
    const across: Measure = M.times(1 / stalls.length, width);
    const run: Measure = M.less(M.less(stallLen(stall.length), root), tip);
    addStall(
      palmSolids,
      stall.id,
      across,
      run,
      [M.times(side * (0.5 - (index + 0.5) / stalls.length), width), middle, ahead(root)],
      PART_FRAMES.Y_TO_POS_Z,
    );
  });

  const thumbSolids: Record<string, IStandingBodies.Solid> = {
    thumbPalm: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: base, height: wall, depth: heel },
      at: [M.times(side, M.plus(edge, M.times(0.5, base))), upper, ahead(M.times(0.5, heel))],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbPalm"),
    },
    thumbBack: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: base, height: wall, depth: heel },
      at: [M.times(side, M.plus(edge, M.times(0.5, base))), lower, ahead(M.times(0.5, heel))],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbBack"),
    },
    thumbHeel: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: M.less(base, wall), height: room, depth: wall },
      at: [M.times(side, M.plus(edge, M.times(0.5, M.less(base, wall)))), middle, ahead(lower)],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbHeel"),
    },
    thumbEdge: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: wall, height: room, depth: heel },
      at: [M.times(side, M.less(M.plus(edge, base), lower)), middle, ahead(M.times(0.5, heel))],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbEdge"),
    },
    crotch: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: webBottom, height: room, depth: wall },
      at: [M.times(side, M.plus(edge, M.times(0.5, webBottom))), middle, ahead(M.less(heel, lower))],
      drawing: dressOf(SPORT_DRESSES.glove, "crotch"),
    },
  };

  addStall(
    thumbSolids,
    "thumb",
    thumbWidth,
    M.less(M.less(thumbLength, heel), tip),
    [M.times(side, M.plus(edge, M.plus(webBottom, M.times(0.5, thumbWidth)))), middle, ahead(heel)],
    PART_FRAMES.Y_TO_POS_Z,
  );

  const webGapHalf: Measure = M.times(0.5, webGap);
  for (let i: number = 0; i < webStraps; i += 1) {
    const strapDepth: Measure = M.less(M.times(1 / webStraps, webDepth), webGap);
    const zPos: Measure = ahead(
      M.plus(heel, M.plus(M.times((i + 0.5) / webStraps, webDepth), webGapHalf)),
    );
    const span: Measure = M.plus(
      webBottom,
      M.times((i + 0.5) / webStraps, M.less(webTop, webBottom)),
    );
    thumbSolids[`web${i}`] = {
      material: "leather",
      color: colors.web,
      weight: { type: "allocated" },
      shape: { type: "box", width: span, height: webThickness, depth: strapDepth },
      at: [M.times(side, M.plus(edge, M.times(0.5, span))), M.less(layer, M.times(0.5, webThickness)), zPos],
    };
  }

  return declareStandingBodies({
    base: "palm",
    bodies: {
      palm: {
        solids: palmSolids,
        sites: {
          hand: {
            at: [0, middle, ahead(0)],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "point" },
          },
          pocket: {
            at: [
              M.times(side, M.less(edge, M.times(0.5, pocketWidth))),
              layer,
              ahead(M.less(root, M.times(0.5, pocketLength))),
            ],
            surface: { type: "rectangle", width: pocketWidth, depth: pocketLength },
          },
        },
      },
      thumbSide: {
        solids: thumbSolids,
      },
    },
    joints: {
      fold: {
        type: "hinge",
        parent: "palm",
        child: "thumbSide",
        at: [M.times(side, edge), layer, ahead(M.times(0.5, root))],
        turn: side > 0 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
        range: [0, foldAngle],
      },
    },
    totalKg: massKg,
  });
}
