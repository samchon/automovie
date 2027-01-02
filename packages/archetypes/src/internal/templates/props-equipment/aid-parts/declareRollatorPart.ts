import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../../../templates/props/AutoMovieArchetypeWalker";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { MOBILITY_AID_DRESSES } from "../mobility-aid-geometry/MOBILITY_AID_DRESSES";
import { ROLLATOR_BUILD } from "../mobility-aid-geometry/ROLLATOR_BUILD";
import { ROLLATOR_UNITS } from "../mobility-aid-geometry/ROLLATOR_UNITS";
import { rollatorFits } from "../mobility-aid-geometry/rollatorFits";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { TUBE_BORE } from "./TUBE_BORE";
import { aidContact } from "./aidContact";
import { declareTubularAid } from "./declareTubularAid";
import { roundGrip } from "./roundGrip";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Nominal aluminium tube wall in metres. */
const WALL: number = 0.0025;

/**
 * A four-wheeled rollator with the user behind it at `-Z`. Its front wheels trail in forks
 * that swivel, a lever under each grip holds the rear wheel on its side, and the seat folds
 * up about its rear edge.
 */
export function declareRollatorPart(
  params: AutoMovieArchetypeWalker.IRollatorPartParams,
  reference: typeof AutoMovieArchetypeWalker.ROLLATOR_REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.tubeWall, params.build]);
  const made = { ...ROLLATOR_BUILD, ...params.build };
  const { grip: gripWidth, rod, lever, rim, trail } = made;
  const { depth, diameter, wheelDiameter, wheelWidth, seatHeight, seatDepth, gripLength } = size;
  const squeeze = size.brakeTravel;
  const tube: Measure = times(0.5, diameter);
  const thin: Measure = times(rod, tube);
  const palm: Measure = times(gripWidth, tube);
  const wheel: Measure = times(0.5, wheelDiameter);
  const tubeWall: Measure = params.tubeWall ?? WALL;
  const tubes = { matter: "aluminium", bore: less(tube, tubeWall) } as const;
  const wires = { matter: "steel" } as const;

  // The wheels' inner faces, and the frame's tubes a little inside them.
  const wheelX: Measure = less(times(0.5, size.width), wheelWidth);
  const x: Measure = less(wheelX, times(made.inset, diameter));
  const frontZ: Measure = less(times(0.5, depth), wheel);
  const backZ: Measure = times(-1, frontZ);
  // A front fork's pin, upright over the middle of its wheel's width.
  const pinX: Measure = plus(wheelX, times(0.5, wheelWidth));
  const pinZ: Measure = plus(frontZ, times(trail, wheelDiameter));
  const crownY: Measure = plus(wheelDiameter, thin);
  const crownRise: Measure = times(made.crownRise, diameter);
  const crownTop: Measure = plus(crownY, crownRise);
  const yokeY: Measure = plus(crownY, times(0.5, crownRise));
  // A grip's top stands at the handle height.
  const gripY: Measure = less(size.height, palm);
  const gripZ: Measure = less(backZ, times(made.gripBehind, diameter));
  const leverY: Measure = less(gripY, times(lever.drop, diameter));
  const leverZ: Measure = less(backZ, times(made.leverBehind, diameter));
  const leverEnd: Measure = less(gripZ, times(lever.reach, gripLength));
  const seatZ: Measure = plus(backZ, times(made.seatAhead, diameter));
  const railZ: Measure = plus(seatZ, seatDepth);
  const seatY: Measure = plus(seatHeight, tube);
  const seatThick: Measure = times(made.seat, diameter);
  const seatWidth: Measure = times(2, x);

  /** A tube of the frame between two places, the lower one first. */
  const strut = (from: IObjectPart.Point, to: IObjectPart.Point): IObjectPart.IPiece =>
    rodBetween(tube, from, to, tubes);
  const cross = (z: Measure): IObjectPart.IPiece =>
    rodPiece(tube, seatWidth, {
      ...tubes,
      at: [0, seatHeight, z],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    });
  const seatMiddle: Measure = plus(seatY, times(0.5, seatThick));
  const pieces: Record<string, IObjectPart.IPiece> = {
    rearBar: cross(backZ),
    frontBar: cross(railZ),
    seat: boxPiece([seatWidth, seatThick, seatDepth], {
      matter: "plastic",
      at: [0, seatMiddle, plus(seatZ, times(0.5, seatDepth))],
      bevel: times(made.seatBevel, diameter),
      on: "seatFold",
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {
    seatFold: {
      type: "hinge",
      range: [0, size.seatFoldTravel],
      at: [0, seatMiddle, seatZ],
      turn: OBJECT_TURNS.Y_TO_NEG_X,
    },
  };
  const sites: Record<string, IObjectPart.ISite> = {
    seat: aidContact({
      at: [0, plus(seatY, seatThick), plus(seatZ, times(0.5, seatDepth))],
      turn: OBJECT_TURNS.TURN_180_Y,
      matter: "plastic",
      on: "seatFold",
    }, { type: "seat", width: seatWidth, depth: seatDepth }),
    tip: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: { type: "point" } },
  };
  const bands: Record<string, NonNullable<IObjectPart["bands"]>[string]> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];

  for (const [name, own, sign] of [["left", "Left", 1], ["right", "Right", -1]] as const) {
    const [out, pin] = [times(sign, x), times(sign, pinX)];
    const [brake, swivel] = [`${name}BrakeLever`, `front${own}Swivel`];
    pieces[`post${own}`] = rodPiece(tube, less(gripY, wheel), {
      ...tubes,
      at: [out, times(0.5, plus(wheel, gripY)), backZ],
    });
    pieces[`fork${own}`] = strut([pin, crownTop, pinZ], [out, seatHeight, railZ]);
    pieces[`rail${own}`] = strut([out, seatHeight, backZ], [out, seatHeight, railZ]);
    pieces[`handle${own}`] = rodPiece(tube, plus(times(made.gripBehind, diameter), gripLength), {
      ...tubes,
      at: [out, gripY, times(0.5, plus(backZ, less(gripZ, gripLength)))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
    const grip: IObjectPart.Point = [out, gripY, less(gripZ, times(0.5, gripLength))];
    pieces[`${name}Grip`] = rodPiece(palm, gripLength, {
      matter: "rubber",
      bore: tube,
      at: grip,
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
    sites[`${name}Grip`] = roundGrip(grip, "z+y", gripLength, palm, { matter: "rubber" });
    pieces[`bracket${own}`] = rodPiece(thin, less(gripY, leverY), {
      ...wires,
      at: [out, times(0.5, plus(leverY, gripY)), leverZ],
    });
    pieces[`lever${own}`] = rodPiece(thin, less(leverZ, leverEnd), {
      ...wires,
      at: [out, leverY, times(0.5, plus(leverZ, leverEnd))],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      on: brake,
    });
    // A squeeze raises the lever's rear end toward its grip.
    moves[brake] = {
      type: "hinge",
      range: [0, squeeze],
      at: [out, leverY, leverZ],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    };
    sites[`${brake}Push`] = {
      at: [out, less(leverY, thin), plus(leverEnd, times(2, thin))],
      turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
      surface: { type: "point" },
      matter: "steel",
      on: brake,
    };

    pieces[`crown${own}`] = rodPiece(times(made.crown, tube), crownRise, {
      matter: "plastic",
      at: [pin, yokeY, pinZ],
      on: swivel,
    });
    pieces[`yoke${own}`] = rodPiece(thin, less(pinX, x), {
      ...wires,
      at: [times(sign, times(0.5, plus(pinX, x))), yokeY, pinZ],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      on: swivel,
    });
    pieces[`elbow${own}`] = ballPiece(thin, { ...wires, at: [out, yokeY, pinZ], on: swivel });
    pieces[`arm${own}`] = rodBetween(thin, [out, wheel, frontZ], [out, yokeY, pinZ], {
      ...wires,
      on: swivel,
    });
    pieces[`knuckle${own}`] = ballPiece(thin, { ...wires, at: [out, wheel, frontZ], on: swivel });
    moves[swivel] = {
      type: "hinge",
      range: "endless",
      at: [pin, crownTop, pinZ],
    };

    for (const [end, z, carrier] of [
      ["front", frontZ, { on: swivel }],
      ["rear", backZ, {}],
    ] as const) {
      const id: string = `${end}${own}Wheel`;
      const spin: string = `${id}Spin`;
      const lying = { at: [pin, wheel, z] as const, turn: OBJECT_TURNS.Y_TO_POS_X_ROLL };
      pieces[id] = rodPiece(wheel, wheelWidth, {
        ...lying,
        matter: "rubber",
        bore: times(rim, wheel),
        on: spin,
      });
      pieces[`${id}Rim`] = rodPiece(times(rim, wheel), times(made.rimWidth, wheelWidth), {
        ...lying,
        matter: "plastic",
        bore: thin,
        on: spin,
      });
      const reach: Measure = plus(less(wheelX, x), times(made.axle, wheelWidth));
      pieces[`${id}Axle`] = rodPiece(thin, reach, {
        ...wires,
        ...carrier,
        at: [times(sign, plus(x, times(0.5, reach))), wheel, z],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      });
      moves[spin] = {
        type: "hinge",
        range: "endless",
        at: [pin, wheel, z],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        ...carrier,
      };
      bands[`${end}${own}Road`] = {
        on: spin,
        radius: wheel,
        interval: [times(-0.5, wheelWidth), times(0.5, wheelWidth)],
        matter: "rubber",
      };
    }
    const held = `rear${own}WheelSpin`;
    couplings.push({
      type: "sum",
      id: `${held}Lock`,
      terms: [{ coordinate: { of: held }, factor: 1 }],
      range: { least: 0, most: 0 },
      while: [{
        coordinate: { of: brake },
        range: { least: times(lever.stop, squeeze), most: squeeze },
      }],
      at: "engaged",
    });
  }
  return declareTubularAid("rollator", {
    height: size.height, width: size.width, depth, diameter, tubeWall,
    wheelDiameter, wheelWidth, seatHeight, seatDepth, gripLength,
    brakeTravel: squeeze, seatFoldTravel: size.seatFoldTravel,
  }, [TUBE_BORE, ...rollatorFits(made)], {
    kg,
    pieces: dressPieces(pieces, MOBILITY_AID_DRESSES.rollator),
    moves,
    sites,
    bands,
    rig: {
      couplings,
      // Both forks turn about an upright pin, so one goes left as the other goes right.
      symmetries: sidesAlike(
        [
          ["leftGrip", "rightGrip"],
          ["leftBrakeLever", "rightBrakeLever"],
          ["leftBrakeLeverPush", "rightBrakeLeverPush"],
          ["frontLeftSwivel", "frontRightSwivel"],
          ["frontLeftWheelSpin", "frontRightWheelSpin"],
          ["rearLeftWheelSpin", "rearRightWheelSpin"],
        ],
        "x",
        [{ of: "frontLeftSwivel" }, { of: "frontRightSwivel" }],
      ),
    },
  }, ROLLATOR_UNITS);
}
