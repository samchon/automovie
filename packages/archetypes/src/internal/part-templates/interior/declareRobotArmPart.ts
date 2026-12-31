import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRobotArm } from "../../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import type { IPartJoint } from "../mechanism/IPartJoint";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import type { PartTurn } from "../mechanism/PartTurn";
import { ballSolid } from "../mechanism/ballSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = Exclude<AutoMovieArchetypeRobotArm.Dimension, "mass">;

/**
 * Declare an arm that stands upright on its plate at rest, with its forearm level toward `+Z` and
 * its two fingers down.
 */
export function declareRobotArmPart(params: AutoMovieArchetypeRobotArm.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = AutoMovieArchetypeRobotArm.REFERENCE.mass, drawings, ...stated } = params;
  const size = sized<Dimension>(AutoMovieArchetypeRobotArm.REFERENCE, stated);
  const { shoulderHeight, forearm, hand, armDiameter, fingerThickness, jaw } = size;
  // Estimated shares of the greater sizes, where no lesser one is stated.
  const plate: PartMeasure = stated.plateThickness ?? times(0.12, shoulderHeight);
  const wide: PartMeasure = times(0.5, stated.columnDiameter ?? times(1.5, armDiameter));
  const joint: PartMeasure = times(0.5, stated.jointDiameter ?? times(1.2, armDiameter));
  const slim: PartMeasure = times(0.5, stated.forearmDiameter ?? times(0.8, armDiameter));
  const palmWidth: PartMeasure = stated.handDiameter ?? times(0.6, armDiameter);
  const palm: PartMeasure = times(0.5, palmWidth);
  const fingerWidth: PartMeasure = stated.fingerWidth ?? times(0.3, armDiameter);
  const gripper: PartMeasure = stated.gripperHeight ?? times(0.2, hand);
  const elbow: PartMeasure = plus(shoulderHeight, size.upperArm);
  const stub: PartMeasure = minus(elbow, stated.wristLength ?? times(0.4, hand));
  const palmY: PartMeasure = minus(elbow, hand);
  const tip: PartMeasure = minus(palmY, size.fingerLength);
  const open: PartMeasure = times(0.5, jaw);

  const turn = (at: PartPoint, about: PartTurn, way: PartMeasure): IPartJoint => ({
    type: "hinge",
    at,
    turn: about,
    range: [times(-1, way), way],
  });
  const housing = (y: PartMeasure, kg: number): IPartSolid =>
    tubeSolid("castIron", [joint, 0], times(2, wide), [times(-1, wide), y, 0], {
      turn: facing("+x"),
      ...heft(kg),
    });
  const upright = (
    radius: PartMeasure,
    low: PartMeasure,
    high: PartMeasure,
    z: PartMeasure,
    kg: number,
  ): IPartSolid => tubeSolid("aluminium", [radius, 0], minus(high, low), [0, low, z], heft(kg));
  // Both fingers move toward the middle.
  const finger = (sign: 1 | -1, drive: IPartJoint["drive"]): IPartMember => ({
    on: "roll",
    joint: {
      type: "slide",
      at: [times(sign, open), palmY, forearm],
      turn: facing(sign === 1 ? "-x" : "+x"),
      range: [0, open],
      drive,
    },
    solids: {
      plate: boxSolid(
        "aluminium",
        [fingerThickness, size.fingerLength, fingerWidth],
        [
          times(sign, plus(open, times(0.5, fingerThickness))),
          times(0.5, plus(palmY, tip)),
          forearm,
        ],
        heft(0.2),
      ),
    },
  });
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          plate: tubeSolid(
            "castIron",
            [times(0.5, size.baseDiameter), 0],
            plate,
            [0, 0, 0],
            heft(14),
          ),
        },
      },
      waist: {
        joint: turn([0, plate, 0], facing("+y"), size.waistTurn),
        solids: {
          column: upright(wide, plate, shoulderHeight, 0, 18),
          housing: housing(shoulderHeight, 8),
        },
      },
      shoulder: {
        on: "waist",
        joint: turn([0, shoulderHeight, 0], facing("+x"), size.shoulderTurn),
        solids: {
          link: upright(times(0.5, armDiameter), shoulderHeight, elbow, 0, 8),
          housing: housing(elbow, 6),
        },
      },
      elbow: {
        on: "shoulder",
        joint: turn([0, elbow, 0], facing("+x"), size.elbowTurn),
        solids: {
          link: tubeSolid("aluminium", [slim, 0], forearm, [0, elbow, 0], {
            turn: facing("+z"),
            ...heft(5),
          }),
          housing: ballSolid("castIron", slim, [0, elbow, forearm], heft(2)),
        },
      },
      wrist: {
        on: "elbow",
        joint: turn([0, elbow, forearm], facing("+x"), size.wristTurn),
        solids: { stub: upright(palm, stub, elbow, forearm, 1) },
      },
      roll: {
        on: "wrist",
        joint: turn([0, stub, forearm], facing("-y"), size.rollTurn),
        solids: {
          palm: upright(palm, plus(palmY, gripper), stub, forearm, 1),
          // As wide as both fingers when they are open.
          gripper: blockSolid(
            "aluminium",
            [times(-1, plus(open, fingerThickness)), palmY, minus(forearm, palm)],
            [plus(open, fingerThickness), plus(palmY, gripper), plus(forearm, palm)],
            heft(1),
          ),
        },
        sites: { grip: pointContact([0, tip, forearm], facing("-y")) },
      },
      leftFinger: finger(1, undefined),
      rightFinger: finger(-1, "follower"),
    },
    couplings: [
      AutoMovieArchetypeCoupling.follow({ id: "rightFingerFollows", leader: "leftFinger", follower: "rightFinger" }),
    ],
    totalKg: mass,
    drawings,
  });
}
