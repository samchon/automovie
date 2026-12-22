import { AutoMovieArchetypeTrousers } from "@automovie/archetypes";
import { AutoMovieGeometryGravity } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentFabric,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/human/src/executable/film/declareHumanFilmTrousers.ts", line: 1, column: 1,
};

/**
 * Cut trousers to a person's own measures and let them follow the person.
 *
 * @param human The wearer, whose id is the performer's too.
 * @param tape The wearer's tape measures.
 * @param id Name of the prop and of its one layer.
 */
export function declareHumanFilmTrousers(
  human: IAutoMovieHumanInput,
  tape: IAutoMovieModelProducts.ITailorMeasurements,
  id: string,
): IAutoMovieMotionPerformance.IProp {
  // The crotch lies 2 % deeper than the top of the leg, as in FreeSewing's titan block.
  const fork: number = tape.waistHeight - (tape.waistHeight - tape.glutealFurrow) * 1.02;
  const leg: AutoMovieArchetypeTrousers.ILeg = {
    thigh: tape.thigh, ease: 0.04, knee: fork - tape.kneeHeight, kneeGirth: tape.knee,
    hem: 0.4, passage: tape.heel, inseam: tape.inseam,
  };
  return {
    id, location: LOCATION, points: {},
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    soft: {
      type: "clothFollow",
      wearer: human.id,
      cloth: {
        type: "layer",
        layer: id,
        dressing: {
          type: "dressing", id, location: LOCATION, wearer: human,
          layers: [{
            id, location: LOCATION, fabric: TWILL, clearance: CLEARANCE, stretch: 0.126,
            at: { x: 0, y: tape.waistHeight, z: 0 },
            garment: {
              ...AutoMovieArchetypeTrousers.draft(LOCATION, {
                density: TWILL.density, pockets: { front: true, back: true },
                waist: quarters(tape.waist / 4), waistEase: quarters(Math.PI / 2 * CLEARANCE),
                seat: quarters(tape.hip / 4), seatEase: quarters(0.01),
                crotch: { front: tape.crotchFront, back: tape.crotchBack },
                crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
                rise: tape.waistHeight - fork, depth: tape.waistToSeat, band: BAND,
                left: leg, right: leg, levels: [], darts: [],
                allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
                segments: 8, spacing: 0.03,
              }),
              id: `${id}.cut`,
            },
          }],
        },
        band: { joint: "hips", depth: BAND },
        colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
        selfCollision: true,
        solver: {
          fixedStepDuration: 1 / 240, maxSteps: 14_400, iterations: 10, referenceSpeed: 1,
          gravity: AutoMovieGeometryGravity.down(), drag: 0,
        },
      },
    },
  };
}

function quarters(value: number): AutoMovieArchetypeTrousers.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}

/** Cotton trouser twill of doi 10.3390/polym17152013, tables 1 and 4. */
const TWILL: IAutoMovieGarmentFabric = {
  id: "cotton-elastane-twill",
  density: 0.22658, thickness: 0.00052, warp: 691.472, weft: 425.985, shear: 89.21, bending: 3.6145e-6, damping: 0,
  indexed: {
    stretchCompliance: 2 / (691.472 + 425.985),
    dihedralCompliance: 1 / (2 * Math.sqrt(3) * 3.6145e-6),
  },
};

/** From the skin to the middle of the cloth, metres. */
const CLEARANCE: number = 0.001;

/** Depth of the waistband, metres. */
const BAND: number = 0.035;
