import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { ellipsePoints } from "../object-parts/ellipsePoints";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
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
  const stated: number = input.webStraps ?? 5;
  const webStraps = { dimension: "{strap.count}" };
  const colors = { ...GLOVE_COLORS, ...input.colors };

  const length: Measure = input.length ?? ref.length;
  const width: Measure = input.width ?? ("width" in ref ? ref.width : 0.18);
  const thickness: Measure = input.thickness ?? (kind === "catcher" ? 0.09 : 0.07);
  const massKg: Measure = input.massKg ?? (kind === "catcher" ? 0.8 : 0.6);
  const wall: Measure = input.leather ?? ref.leather;
  const root: Measure = input.fingerRoot ?? ref.fingerRoot;
  const heel: Measure = input.heelLength ?? ref.heelLength;
  const tip: Measure = input.tipLength ?? ref.tipLength;
  const tipShare: Measure = input.tipShare ?? ref.tipShare;
  const corner: Measure = input.corner ?? ref.corner;
  const thumbLength: Measure = input.thumbLength ?? ref.thumbLength;
  const thumbWidth: Measure = input.thumbWidth ?? ref.thumbWidth;
  const webTop: Measure = input.webTop ?? ref.webTop;
  const webBottom: Measure = input.webBottom ?? ref.webBottom;
  const webDepth: Measure = input.webDepth ?? ref.webDepth;
  const webThickness: Measure = input.webThickness ?? ref.webThickness;
  const webGap: Measure = input.webGap ?? ref.webGap;
  const strap: Measure = input.strapWidth ?? ref.strapWidth;
  const backOpening: Measure = input.backOpening ?? ref.backOpening;
  const pocketWidth: Measure = input.pocketWidth ?? MEASURE.times(0.5, width);
  const pocketLength: Measure = input.pocketLength ?? MEASURE.times(1 / 3, length);
  const foldAngle: Measure = input.foldAngle ?? ref.foldAngle;

  const layer: Measure = MEASURE.times(0.5, thickness);
  const edge: Measure = MEASURE.times(0.5, width);
  const middle: Measure = MEASURE.times(0.5, layer);
  const room: Measure = MEASURE.less(layer, MEASURE.times(2, wall));
  const upper: Measure = MEASURE.less(layer, MEASURE.times(0.5, wall));
  const lower: Measure = MEASURE.times(0.5, wall);
  const back: Measure = MEASURE.plus(strap, backOpening);
  const base: Measure = MEASURE.plus(webBottom, thumbWidth);
  const ahead = (reach: Measure): Measure => MEASURE.less(reach, MEASURE.times(0.5, length));

  const palmSolids: Record<string, IStandingBodies.Solid> = {
    glove: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: root },
      at: [0, upper, ahead(MEASURE.times(0.5, root))],
      drawing: dressOf(SPORT_DRESSES.glove, "glove"),
    },
    back: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: MEASURE.less(root, back) },
      at: [0, lower, ahead(MEASURE.times(0.5, MEASURE.plus(root, back)))],
      drawing: dressOf(SPORT_DRESSES.glove, "back"),
    },
    strap: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: strap },
      at: [0, lower, ahead(MEASURE.times(0.5, strap))],
      drawing: dressOf(SPORT_DRESSES.glove, "strap"),
    },
    outerEdge: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: wall, height: room, depth: root },
      at: [MEASURE.times(side, MEASURE.less(lower, edge)), middle, ahead(MEASURE.times(0.5, root))],
      drawing: dressOf(SPORT_DRESSES.glove, "outerEdge"),
    },
    innerEdge: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: wall, height: room, depth: MEASURE.less(root, heel) },
      at: [MEASURE.times(side, MEASURE.less(edge, lower)), middle, ahead(MEASURE.times(0.5, MEASURE.plus(root, heel)))],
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
    turn: IStandingBodies.Turn | IStandingBodies.ITurns,
    origin?: IStandingBodies.Point,
  ): void => {
    const half: Measure = MEASURE.times(0.5, across);
    const inH: Measure = MEASURE.less(middle, wall);
    const inW: Measure = MEASURE.less(half, wall);
    target[id] = {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        closed: true,
        outer: [
          chamferedSection<string>("xz", 0, half, middle, corner),
          chamferedSection<string>("xz", run, half, middle, corner),
        ],
        inner: [
          chamferedSection<string>("xz", 0, inW, inH, corner),
          chamferedSection<string>("xz", run, inW, inH, corner),
        ],
      },
      at,
      turn,
      origin,
    };
    target[`${id}Tip`] = {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [
          chamferedSection<string>("xz", run, half, middle, corner),
          chamferedSection<string>(
            "xz",
            MEASURE.plus(run, tip),
            MEASURE.times(tipShare, half),
            MEASURE.times(tipShare, middle),
            MEASURE.times(tipShare, corner),
          ),
        ],
      },
      at,
      turn,
      origin,
    };
  };

  stalls.forEach((stall, index) => {
    const across: Measure = MEASURE.times(MEASURE.over(1, stalls.length), width);
    const run: Measure = MEASURE.less(MEASURE.less(stallLen(stall.length), root), tip);
    addStall(
      palmSolids,
      stall.id,
      across,
      run,
      [MEASURE.times(side, MEASURE.times(MEASURE.less(0.5, MEASURE.over(MEASURE.plus(index, 0.5), stalls.length)), width)), middle, ahead(root)],
      PART_FRAMES.Y_TO_POS_Z,
    );
  });

  const thumbSolids: Record<string, IStandingBodies.Solid> = {
    thumbPalm: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: base, height: wall, depth: heel },
      at: [MEASURE.times(side, MEASURE.plus(edge, MEASURE.times(0.5, base))), upper, ahead(MEASURE.times(0.5, heel))],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbPalm"),
    },
    thumbBack: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: base, height: wall, depth: heel },
      at: [MEASURE.times(side, MEASURE.plus(edge, MEASURE.times(0.5, base))), lower, ahead(MEASURE.times(0.5, heel))],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbBack"),
    },
    thumbHeel: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: MEASURE.less(base, wall), height: room, depth: wall },
      at: [MEASURE.times(side, MEASURE.plus(edge, MEASURE.times(0.5, MEASURE.less(base, wall)))), middle, ahead(lower)],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbHeel"),
    },
    thumbEdge: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: wall, height: room, depth: heel },
      at: [MEASURE.times(side, MEASURE.less(MEASURE.plus(edge, base), lower)), middle, ahead(MEASURE.times(0.5, heel))],
      drawing: dressOf(SPORT_DRESSES.glove, "thumbEdge"),
    },
    crotch: {
      material: "leather",
      color: colors.leather,
      weight: { type: "allocated" },
      shape: { type: "box", width: webBottom, height: room, depth: wall },
      at: [MEASURE.times(side, MEASURE.plus(edge, MEASURE.times(0.5, webBottom))), middle, ahead(MEASURE.less(heel, lower))],
      drawing: dressOf(SPORT_DRESSES.glove, "crotch"),
    },
  };

  // The inside edge of the thumb starts at the crotch. Its long axis follows
  // the change in web width, with the same lean on the other hand reflected.
  const lean: Measure = { dimension: "thumbLean" };
  const thumbRoot: Measure = MEASURE.plus(edge, webBottom);
  addStall(
    thumbSolids,
    "thumb",
    thumbWidth,
    MEASURE.less(MEASURE.less(thumbLength, heel), tip),
    [MEASURE.times(side, thumbRoot), middle, ahead(heel)],
    { turns: [{ axis: "y", degrees: MEASURE.times(side, lean) }, { axis: "x", degrees: 90 }] },
    [MEASURE.times(MEASURE.times(-0.5, side), thumbWidth), 0, 0],
  );

  // Each strap ends on the bevel of the thumb at both its near and far corners.
  const bevel = ellipsePoints("gloveWeb");
  const corners = [webThickness, 0].map((depth, layerIndex) => {
    const inset = MEASURE.most(0, MEASURE.less(corner, depth));
    return {
      y: MEASURE.less(layer, depth),
      bevel: bevel.at(`bevel${layerIndex}`, inset, inset, lean),
    };
  });
  const gap: Measure = MEASURE.times(0.5, webGap);
  const palmEdge = (reach: Measure, y: Measure) => ({
    x: MEASURE.times(side, edge),
    y,
    z: ahead(MEASURE.plus(heel, reach)),
  });
  const thumbEdge = (
    reach: { x: Measure; y: Measure },
    { y, bevel: inset }: (typeof corners)[number],
  ) => ({
    x: MEASURE.times(side, MEASURE.plus(thumbRoot, reach.y, inset.x)),
    y,
    z: ahead(MEASURE.less(MEASURE.plus(heel, reach.x), inset.y)),
  });
  const i = { dimension: "{strap}" };
  const near = MEASURE.plus(MEASURE.times(MEASURE.over(i, webStraps), webDepth), gap);
  const far = MEASURE.less(MEASURE.times(MEASURE.over(MEASURE.plus(i, 1), webStraps), webDepth), gap);
  const along = (depth: Measure) => ({
    x: MEASURE.times(depth, MEASURE.cosine(lean)),
    y: MEASURE.times(depth, MEASURE.sine(lean)),
  });
  const start = along(near);
  const end = along(far);
  const web: IStandingBodies.Solid = {
    material: "leather",
    color: colors.web,
    weight: { type: "allocated" },
    shape: {
      type: "loft",
      outer: corners.map((face) => [
        palmEdge(near, face.y),
        thumbEdge(start, face),
        thumbEdge(end, face),
        palmEdge(far, face.y),
      ]),
    },
    at: [0, 0, 0],
  };

  const glove = declareStandingBodies({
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
              MEASURE.times(side, MEASURE.less(edge, MEASURE.times(0.5, pocketWidth))),
              layer,
              ahead(MEASURE.less(root, MEASURE.times(0.5, pocketLength))),
            ],
            surface: { type: "rectangle", width: pocketWidth, depth: pocketLength },
          },
        },
      },
      thumbSide: {
        solids: thumbSolids,
        solidGroups: [{
          index: "strap",
          count: { name: "webStraps", value: stated, least: 0, reason: "Each strap spans the web." },
          solids: { "web{strap}": web },
        }],
      },
    },
    joints: {
      fold: {
        type: "hinge",
        parent: "palm",
        child: "thumbSide",
        at: [MEASURE.times(side, edge), layer, ahead(MEASURE.times(0.5, root))],
        turn: side > 0 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
        range: [0, foldAngle],
      },
    },
    totalKg: massKg,
  });
  return passedOn(bevel.bind(glove), {
    bindings: { widening: MEASURE.less(webTop, webBottom), depth: webDepth },
    draw: {
      family: "gloveThumb",
      units: { widening: "m", depth: "m", thumbLean: "degrees" },
      laws: { thumbLean: { type: "inclination", rise: "widening", run: "depth" } },
    },
  });
}
