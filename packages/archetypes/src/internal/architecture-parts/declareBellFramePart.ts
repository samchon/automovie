import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { projected } from "../authored-measures/projected";
import { BELL_FRAME_UNITS } from "../mounted-fixtures/BELL_FRAME_UNITS";
import { BELL_PROFILE } from "../mounted-fixtures/BELL_PROFILE";
import { BELL_FRAME_REFERENCE } from "../mounted-fixtures/BELL_FRAME_REFERENCE";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareBellFramePartParams } from "./IDeclareBellFramePartParams";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeBellFrame.Dimension;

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
          terms: { bellDiameter: { operator: "*", left: 0.5, right: crown }, bellWall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The bell is hollow up to its crown.",
        },
        {
          terms: { bellHeight: { operator: "-", left: { operator: "-", left: 1, right: flareHeight }, right: lipHeight }, bellWall: -1 },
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
      width: params.width ?? BELL_FRAME_REFERENCE.width,
      depth: params.depth ?? BELL_FRAME_REFERENCE.depth,
      height: params.height ?? BELL_FRAME_REFERENCE.height,
      postWidth: params.postWidth ?? BELL_FRAME_REFERENCE.postWidth,
      roofRise: params.roofRise ?? BELL_FRAME_REFERENCE.roofRise,
      plinthHeight: params.plinthHeight ?? BELL_FRAME_REFERENCE.plinthHeight,
      stepDepth: params.stepDepth ?? BELL_FRAME_REFERENCE.stepDepth,
      bellDiameter: params.bellDiameter ?? BELL_FRAME_REFERENCE.bellDiameter,
      bellHeight: params.bellHeight ?? BELL_FRAME_REFERENCE.bellHeight,
      bellWall: params.bellWall ?? BELL_FRAME_REFERENCE.bellWall,
      bellTravel: params.bellTravel ?? BELL_FRAME_REFERENCE.bellTravel,
      clapperLength: params.clapperLength ?? BELL_FRAME_REFERENCE.clapperLength,
      clapperTravel: params.clapperTravel ?? BELL_FRAME_REFERENCE.clapperTravel,
      eaves: params.eaves,
      mass: params.mass ?? BELL_FRAME_REFERENCE.mass,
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
      const eave = MEASURE.less(height, roofRise);
      const postH = MEASURE.less(eave, plinth);
      const inner = MEASURE.less(width, MEASURE.times(2, post));
      const overhang = MEASURE.plus(MEASURE.times(0.5, width), eaves);
      const mouthR = MEASURE.times(0.5, bellDiameter);
      const waist = MEASURE.times(form.waist, mouthR);
      const crownR = MEASURE.times(form.crown, mouthR);
      const ironR = MEASURE.times(form.iron, mouthR);
      const flareH = MEASURE.times(form.flareHeight, bellHeight);
      const lipH = MEASURE.times(form.lipHeight, bellHeight);
      const shoulderH = MEASURE.less(MEASURE.less(MEASURE.less(bellHeight, flareH), lipH), wall);
      const crossMinY = MEASURE.less(eave, post);
      const axleY = MEASURE.less(crossMinY, MEASURE.times(form.drop, mouthR));
      const crownTopY = MEASURE.less(crossMinY, MEASURE.times(MEASURE.plus(form.drop, form.yoke), mouthR));
      const crownBotY = MEASURE.less(crownTopY, wall);
      const shoulderBotY = MEASURE.less(crownBotY, shoulderH);
      const flareBotY = MEASURE.less(shoulderBotY, flareH);
      const lipBotY = MEASURE.less(flareBotY, lipH);
      const lipMidY = MEASURE.plus(lipBotY, MEASURE.times(0.5, lipH));
      const reach = MEASURE.times(MEASURE.plus(form.hanger, form.iron), mouthR);
      const boardDress = dressOf(FITTING_DETAILS.bellFrame, "crossbeam");
      const axleDress = dressOf(FITTING_DETAILS.bellFrame, "axle");
      const crownDress = dressOf(FITTING_DETAILS.bellFrame, "bell-crown");
      const lipDress = dressOf(FITTING_DETAILS.bellFrame, "bell-lip");

      const plinthDepth = MEASURE.plus(depth, step);
      const plinthCenterZ = MEASURE.times(0.5, step);
      const postOffsetX = MEASURE.less(MEASURE.times(0.5, width), MEASURE.times(0.5, post));
      const postOffsetZ = MEASURE.less(MEASURE.times(0.5, depth), MEASURE.times(0.5, post));

      const frameSolids: Record<string, IStandingBodies.Solid> = {
        plinth: {
          shape: { type: "box", width, height: plinth, depth: plinthDepth },
          at: [0, MEASURE.times(0.5, plinth), plinthCenterZ],
          material: "concrete",
          color: colors.plinth,
          share: 4,
        },
        crossbeam: {
          shape: { type: "box", width: inner, height: post, depth: post },
          at: [0, MEASURE.less(eave, MEASURE.times(0.5, post)), 0],
          material: "wood",
          color: colors.timber,
          share: 1,
          drawing: boardDress,
        },
        canopy: {
          shape: {
            type: "extrusion",
            outer: [
              { x: MEASURE.times(-1, overhang), y: 0 },
              { x: overhang, y: 0 },
              { x: 0, y: roofRise },
            ],
            depth: MEASURE.plus(depth, MEASURE.times(2, eaves)),
          },
          at: [0, eave, 0],
          material: "wood",
          color: colors.canopy,
          share: 2.5,
        },
        axle: {
          shape: { type: "cylinder", radius: ironR, height: MEASURE.times(2, reach) },
          at: [0, axleY, 0],
          turn: facing("+x", "+y"),
          material: "steel",
          color: colors.iron,
          share: 0.4,
          drawing: axleDress,
        },
      };

      for (const side of [-1, 1] as const) {
        const px = MEASURE.times(side, postOffsetX);
        for (const end of [-1, 1] as const) {
          frameSolids[`post-${side}-${end}`] = {
            shape: { type: "box", width: post, height: postH, depth: post },
            at: [px, MEASURE.plus(plinth, MEASURE.times(0.5, postH)), MEASURE.times(end, postOffsetZ)],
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
            depth: MEASURE.less(depth, MEASURE.times(2, post)),
          },
          at: [px, MEASURE.less(eave, MEASURE.times(0.5, post)), 0],
          material: "wood",
          color: colors.timber,
          share: 1,
          drawing: boardDress,
        };
        const hx = MEASURE.times(MEASURE.times(side, form.hanger), mouthR);
        frameSolids[`hanger-${side}`] = {
          shape: {
            type: "cylinder",
            radius: ironR,
            height: MEASURE.times(form.drop, mouthR),
          },
          at: [hx, MEASURE.times(0.5, MEASURE.plus(crossMinY, axleY)), 0],
          material: "steel",
          color: colors.iron,
          share: 0.2,
        };
      }

      const inside = (outer: PartMeasure): PartMeasure => MEASURE.less(outer, wall);

      return declareStandingBodies({
        base: "frame",
        totalKg: mass,
        bodies: {
          frame: {
            solids: frameSolids,
            sites: {
              step: padSite(
                [width, step],
                [0, plinth, MEASURE.plus(MEASURE.times(0.5, depth), MEASURE.times(0.5, step))],
              ),
            },
          },
          bell: {
            solids: {
              yoke: {
                shape: {
                  type: "cylinder",
                  radius: ironR,
                  height: MEASURE.times(form.yoke, mouthR),
                },
                at: [0, MEASURE.times(0.5, MEASURE.plus(axleY, crownTopY)), 0],
                material: "steel",
                color: colors.iron,
                share: 0.3,
              },
              "bell-crown": {
                shape: { type: "cylinder", radius: crownR, height: wall },
                at: [0, MEASURE.less(crownTopY, MEASURE.times(0.5, wall)), 0],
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
                    { y: 0, outer: MEASURE.times(form.lip, mouthR), inner: inside(mouthR) },
                    { y: lipH, outer: MEASURE.times(form.lip, mouthR), inner: inside(mouthR) },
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
                [0, lipMidY, MEASURE.times(form.lip, mouthR)],
                facing("+z", "+x"),
              ),
            },
          },
          clapper: {
            solids: {
              "clapper-rod": {
                shape: {
                  type: "cylinder",
                  radius: MEASURE.times(form.rod, mouthR),
                  height: clapperLength,
                },
                at: [0, MEASURE.less(crownBotY, MEASURE.times(0.5, clapperLength)), 0],
                material: "steel",
                color: colors.iron,
                share: 0.25,
              },
              clapper: {
                shape: { type: "sphere", radius: MEASURE.times(form.ball, mouthR) },
                at: [0, MEASURE.less(crownBotY, clapperLength), 0],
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
            range: [MEASURE.times(-1, bellTravel), bellTravel],
          },
          clapper: {
            type: "hinge",
            parent: "bell",
            child: "clapper",
            at: [0, crownBotY, 0],
            turn: facing("+x", "+z"),
            range: [MEASURE.times(-1, clapperTravel), clapperTravel],
          },
        },
      }, "growth");
    },
  );
}
