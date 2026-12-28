import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { projected } from "../authored-measures/projected";
import { BELL_FRAME_UNITS } from "../mounted-fixtures/BELL_FRAME_UNITS";
import { BELL_PROFILE } from "../mounted-fixtures/BELL_PROFILE";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeBellFrame.Dimension;

const REF = {
  width: 1.55,
  depth: 1.3,
  height: 2.75,
  postWidth: 0.14,
  roofRise: 0.4,
  plinthHeight: 0.22,
  stepDepth: 0.38,
  bellDiameter: 0.81,
  bellHeight: 0.65,
  bellWall: 0.02,
  bellTravel: 40,
  clapperLength: 0.714,
  clapperTravel: 28,
  mass: 155,
} as const;

/** Parameters for declaring a swinging civic bell in an open timber frame as a part. */
export interface IDeclareBellFramePartParams
  extends Partial<Record<Exclude<Dimension, "clapperDrop">, PartMeasure>> {
  /** Bell profile and ironwork proportion overrides over {@link BELL_PROFILE}. */
  readonly bell?: Partial<AutoMovieArchetypeBellFrame.IBellForm>;

  /** Color overrides over {@link FIXTURE_COLORS.bellFrame}. */
  readonly colors?: Readonly<
    Partial<Record<"plinth" | "timber" | "canopy" | "bell" | "lip" | "iron", string>>
  >;
}

/**
 * Declare a swinging civic bell in an open timber frame on a stepped plinth,
 * with nested `bell` and `clapper` hinges, `step` plinth site and riding `lip` strike site.
 */
export function declareBellFramePart(
  params: IDeclareBellFramePartParams = {},
): IAutoMoviePartAssembly {
  const form: AutoMovieArchetypeBellFrame.IBellForm = {
    ...BELL_PROFILE,
    ...params.bell,
  };
  const colors = { ...FIXTURE_COLORS.bellFrame, ...params.colors };
  const { crown, flareHeight, lipHeight } = form;

  return declareDrawnPart<Dimension>(
    {
      family: "bell frame",
      units: BELL_FRAME_UNITS,
      laws: {
        eaves: { operator: "*", left: 1, right: { dimension: "postWidth" } },
        clapperDrop: projected("clapperLength", "clapperTravel"),
      },
      limits: authoredLimits<Dimension>(BELL_FRAME_UNITS, {
        width: "Frame width.",
        depth: "Frame depth.",
        height: "Roof ridge height.",
        postWidth: "Post and beam thickness.",
        roofRise: "Gable roof rise.",
        plinthHeight: "Plinth height.",
        stepDepth: "Front plinth step depth.",
        bellDiameter: "Bell mouth diameter.",
        bellHeight: "Bell height.",
        bellWall: "Bell wall thickness.",
        bellTravel: "Bell swing angle.",
        clapperLength: "Clapper length.",
        clapperTravel: "Clapper swing angle.",
        mass: "Bell frame total mass.",
      }),
      constraints: [
        {
          terms: { depth: 1, postWidth: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The side beams run from post to post.",
        },
        {
          terms: { bellDiameter: 0.5 * crown, bellWall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The bell is hollow up to its crown.",
        },
        {
          terms: { bellHeight: 1 - flareHeight - lipHeight, bellWall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The bell's shoulder rises over its flare.",
        },
        {
          terms: { clapperDrop: 1, bellWall: 1, bellHeight: -1 },
          minimum: 0,
          reason: "The struck clapper hangs down to the lip.",
        },
      ],
    },
    {
      width: params.width ?? REF.width,
      depth: params.depth ?? REF.depth,
      height: params.height ?? REF.height,
      postWidth: params.postWidth ?? REF.postWidth,
      roofRise: params.roofRise ?? REF.roofRise,
      plinthHeight: params.plinthHeight ?? REF.plinthHeight,
      stepDepth: params.stepDepth ?? REF.stepDepth,
      bellDiameter: params.bellDiameter ?? REF.bellDiameter,
      bellHeight: params.bellHeight ?? REF.bellHeight,
      bellWall: params.bellWall ?? REF.bellWall,
      bellTravel: params.bellTravel ?? REF.bellTravel,
      clapperLength: params.clapperLength ?? REF.clapperLength,
      clapperTravel: params.clapperTravel ?? REF.clapperTravel,
      eaves: params.eaves,
      mass: params.mass ?? REF.mass,
    },
    (q) => {
      const {
        width,
        depth,
        height,
        postWidth: post,
        roofRise,
        plinthHeight: plinth,
        stepDepth: step,
        bellDiameter,
        bellHeight,
        bellWall: wall,
        bellTravel,
        clapperLength,
        clapperTravel,
        eaves,
        mass,
      } = q;
      const eave = M.less(height, roofRise);
      const postH = M.less(eave, plinth);
      const inner = M.less(width, M.times(2, post));
      const overhang = M.plus(M.times(0.5, width), eaves);
      const mouthR = M.times(0.5, bellDiameter);
      const waist = M.times(form.waist, mouthR);
      const crownR = M.times(form.crown, mouthR);
      const ironR = M.times(form.iron, mouthR);
      const flareH = M.times(form.flareHeight, bellHeight);
      const lipH = M.times(form.lipHeight, bellHeight);
      const shoulderH = M.less(M.less(M.less(bellHeight, flareH), lipH), wall);
      const crossMinY = M.less(eave, post);
      const axleY = M.less(crossMinY, M.times(form.drop, mouthR));
      const crownTopY = M.less(crossMinY, M.times(form.drop + form.yoke, mouthR));
      const crownBotY = M.less(crownTopY, wall);
      const shoulderBotY = M.less(crownBotY, shoulderH);
      const flareBotY = M.less(shoulderBotY, flareH);
      const lipBotY = M.less(flareBotY, lipH);
      const lipMidY = M.plus(lipBotY, M.times(0.5, lipH));
      const reach = M.times(form.hanger + form.iron, mouthR);
      const boardDress = dressOf(FITTING_DETAILS.bellFrame, "crossbeam");
      const axleDress = dressOf(FITTING_DETAILS.bellFrame, "axle");
      const crownDress = dressOf(FITTING_DETAILS.bellFrame, "bell-crown");
      const lipDress = dressOf(FITTING_DETAILS.bellFrame, "bell-lip");

      const plinthDepth = M.plus(depth, step);
      const plinthCenterZ = M.times(0.5, step);
      const postOffsetX = M.less(M.times(0.5, width), M.times(0.5, post));
      const postOffsetZ = M.less(M.times(0.5, depth), M.times(0.5, post));

      const frameSolids: Record<string, IStandingBodies.Solid> = {
        plinth: {
          shape: { type: "box", width, height: plinth, depth: plinthDepth },
          at: [0, M.times(0.5, plinth), plinthCenterZ],
          material: "concrete",
          color: colors.plinth,
          share: 4,
        },
        crossbeam: {
          shape: { type: "box", width: inner, height: post, depth: post },
          at: [0, M.less(eave, M.times(0.5, post)), 0],
          material: "wood",
          color: colors.timber,
          share: 1,
          drawing: boardDress,
        },
        canopy: {
          shape: {
            type: "extrusion",
            outer: [
              { x: M.times(-1, overhang), y: 0 },
              { x: overhang, y: 0 },
              { x: 0, y: roofRise },
            ],
            depth: M.plus(depth, M.times(2, eaves)),
          },
          at: [0, eave, 0],
          material: "wood",
          color: colors.canopy,
          share: 2.5,
        },
        axle: {
          shape: { type: "cylinder", radius: ironR, height: M.times(2, reach) },
          at: [0, axleY, 0],
          turn: facing("+x", "+y"),
          material: "steel",
          color: colors.iron,
          share: 0.4,
          drawing: axleDress,
        },
      };

      for (const side of [-1, 1] as const) {
        const px = M.times(side, postOffsetX);
        for (const end of [-1, 1] as const) {
          frameSolids[`post-${side}-${end}`] = {
            shape: { type: "box", width: post, height: postH, depth: post },
            at: [px, M.plus(plinth, M.times(0.5, postH)), M.times(end, postOffsetZ)],
            material: "wood",
            color: colors.timber,
            share: 1.2,
            drawing: boardDress,
          };
        }
        frameSolids[`side-beam-${side}`] = {
          shape: {
            type: "box",
            width: post,
            height: post,
            depth: M.less(depth, M.times(2, post)),
          },
          at: [px, M.less(eave, M.times(0.5, post)), 0],
          material: "wood",
          color: colors.timber,
          share: 1,
          drawing: boardDress,
        };
        const hx = M.times(side * form.hanger, mouthR);
        frameSolids[`hanger-${side}`] = {
          shape: {
            type: "cylinder",
            radius: ironR,
            height: M.times(form.drop, mouthR),
          },
          at: [hx, M.times(0.5, M.plus(crossMinY, axleY)), 0],
          material: "steel",
          color: colors.iron,
          share: 0.2,
        };
      }

      const inside = (outer: PartMeasure): PartMeasure => M.less(outer, wall);

      return declareStandingBodies({
        base: "frame",
        totalKg: mass,
        bodies: {
          frame: {
            solids: frameSolids,
            sites: {
              step: padSite(
                [width, step],
                [0, plinth, M.plus(M.times(0.5, depth), M.times(0.5, step))],
              ),
            },
          },
          bell: {
            solids: {
              yoke: {
                shape: {
                  type: "cylinder",
                  radius: ironR,
                  height: M.times(form.yoke, mouthR),
                },
                at: [0, M.times(0.5, M.plus(axleY, crownTopY)), 0],
                material: "steel",
                color: colors.iron,
                share: 0.3,
              },
              "bell-crown": {
                shape: { type: "cylinder", radius: crownR, height: wall },
                at: [0, M.less(crownTopY, M.times(0.5, wall)), 0],
                material: "brass",
                color: colors.bell,
                share: 0.8,
                drawing: crownDress,
              },
              "bell-shoulder": {
                shape: {
                  type: "tube",
                  stations: [
                    { y: 0, outer: waist, inner: inside(waist) },
                    { y: shoulderH, outer: crownR, inner: inside(crownR) },
                  ],
                },
                at: [0, shoulderBotY, 0],
                material: "brass",
                color: colors.bell,
                share: 1.5,
              },
              "bell-flare": {
                shape: {
                  type: "tube",
                  stations: [
                    { y: 0, outer: mouthR, inner: inside(mouthR) },
                    { y: flareH, outer: waist, inner: inside(waist) },
                  ],
                },
                at: [0, flareBotY, 0],
                material: "brass",
                color: colors.bell,
                share: 1.5,
              },
              "bell-lip": {
                shape: {
                  type: "tube",
                  stations: [
                    { y: 0, outer: M.times(form.lip, mouthR), inner: inside(mouthR) },
                    { y: lipH, outer: M.times(form.lip, mouthR), inner: inside(mouthR) },
                  ],
                },
                at: [0, lipBotY, 0],
                material: "brass",
                color: colors.lip,
                share: 1.2,
                drawing: lipDress,
              },
            },
            sites: {
              lip: padSite(
                [lipH, lipH],
                [0, lipMidY, M.times(form.lip, mouthR)],
                facing("+z", "+x"),
              ),
            },
          },
          clapper: {
            solids: {
              "clapper-rod": {
                shape: {
                  type: "cylinder",
                  radius: M.times(form.rod, mouthR),
                  height: clapperLength,
                },
                at: [0, M.less(crownBotY, M.times(0.5, clapperLength)), 0],
                material: "steel",
                color: colors.iron,
                share: 0.25,
              },
              clapper: {
                shape: { type: "sphere", radius: M.times(form.ball, mouthR) },
                at: [0, M.less(crownBotY, clapperLength), 0],
                material: "brass",
                color: colors.lip,
                share: 0.5,
              },
            },
          },
        },
        joints: {
          bell: {
            type: "hinge",
            parent: "frame",
            child: "bell",
            at: [0, axleY, 0],
            turn: facing("+x", "+z"),
            range: [M.times(-1, bellTravel), bellTravel],
          },
          clapper: {
            type: "hinge",
            parent: "bell",
            child: "clapper",
            at: [0, crownBotY, 0],
            turn: facing("+x", "+z"),
            range: [M.times(-1, clapperTravel), clapperTravel],
          },
        },
      });
    },
  );
}
