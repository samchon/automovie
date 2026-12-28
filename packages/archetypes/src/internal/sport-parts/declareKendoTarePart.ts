import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKendoTare } from "../../models/sport/equipment/AutoMovieArchetypeKendoTare";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";
import { geared } from "../rig-ties/geared";
import { KENDO_TARE_REFERENCE } from "../sport-implements/KENDO_TARE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * The tare, the waist guard of kendo armour: a three-panel belt whose sides wrap round the
 * hips (`wrapLeft`, `wrapRight`) and three front flaps (`hangLeft`, `hangMiddle`, `hangRight`)
 * with two coupled rear flaps (`hangRearLeft`, `hangRearRight`).
 */
export function declareKendoTarePart(
  input: AutoMovieArchetypeKendoTare.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? 0.4;
  const height: Measure = input.height ?? 0.22;
  const depth: Measure = input.depth ?? 0.02;
  const pad: Measure = input.padThickness ?? 0.02;
  const beltHeight: Measure = input.beltHeight ?? M.times(0.2, height);
  const beltTurn: Measure = input.beltTurn ?? KENDO_TARE_REFERENCE.beltTurn!;
  const beltBend: Measure = input.beltBend ?? KENDO_TARE_REFERENCE.beltBend!;
  const flapWidth: Measure = input.flapWidth ?? M.times(0.3, width);
  const flapSwing: Measure = input.flapSwing ?? KENDO_TARE_REFERENCE.flapSwing!;
  const rearFlapWidth: Measure = input.rearFlapWidth ?? M.times(0.25, width);
  const rearFlapHeight: Measure = input.rearFlapHeight ?? M.times(0.8, height);
  const massKg: Measure = input.massKg ?? 0.5;
  const colors = { ...SPORT_COLORS.kendoTare, ...input.colors };

  const panelW: Measure = M.times(1 / 3, width);
  const halfPanelW: Measure = M.times(0.5, panelW);
  const halfDepth: Measure = M.times(0.5, depth);
  const halfBeltH: Measure = M.times(0.5, beltHeight);
  const halfPad: Measure = M.times(0.5, pad);
  const halfFlapH: Measure = M.times(0.5, height);
  const halfRearH: Measure = M.times(0.5, rearFlapHeight);
  const beltDress = dressOf(SPORT_DRESSES.kendoTare, "belt");
  const flapDress = dressOf(SPORT_DRESSES.kendoTare, "leftFlap");

  const bodies: Record<string, IStandingBodies.IBody> = {
    belt: {
      solids: {
        belt: {
          material: "fabric",
          color: colors.pad,
          weight: { type: "allocated" },
          shape: { type: "box", width: panelW, height: beltHeight, depth },
          at: [0, 0, halfDepth],
          drawing: beltDress,
        },
      },
      sites: {
        wear: {
          at: [0, 0, 0],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          surface: { type: "point" },
        },
      },
    },
    middleFlap: {
      solids: {
        flap: {
          material: "fabric",
          color: colors.pad,
          weight: { type: "allocated" },
          shape: { type: "box", width: flapWidth, height, depth: pad },
          at: [0, M.times(-1, halfFlapH), M.plus(depth, halfPad)],
          drawing: flapDress,
        },
      },
    },
  };

  const joints: Record<string, IStandingBodies.IJoint> = {
    hangMiddle: {
      type: "hinge",
      parent: "belt",
      child: "middleFlap",
      at: [0, 0, depth],
      turn: PART_FRAMES.Y_TO_NEG_X,
      range: [0, flapSwing],
    },
  };

  for (const { side, cap, lower } of [
    { side: 1, cap: "Left", lower: "left" },
    { side: -1, cap: "Right", lower: "right" },
  ] as const) {
    const seamX: Measure = M.times(side, halfPanelW);
    const angle: Measure = M.times(side, beltTurn);
    const cosT: Measure = M.cosine(angle);
    const sinT: Measure = M.sine(angle);
    // Point at local (lx, ly, lz) on the turned side panel in model frame.
    const onSide = (lx: Measure, ly: Measure, lz: Measure): IStandingBodies.Point => [
      M.plus(seamX, M.plus(M.times(lx, cosT), M.times(lz, sinT))),
      ly,
      M.plus(M.times(-1, M.times(lx, sinT)), M.times(lz, cosT)),
    ];
    const sideTurn = turnedFrame("y", angle);
    // Axis of local -X turned by angle around +Y (hinge for flaps on the turned side panel).
    const flapTurn: IStandingBodies.Turn = [
      M.times(0.5, M.plus(M.cosine(M.times(0.5, angle)), M.sine(M.times(0.5, angle)))),
      M.times(-0.5, M.less(M.cosine(M.times(0.5, angle)), M.sine(M.times(0.5, angle)))),
      M.times(0.5, M.less(M.cosine(M.times(0.5, angle)), M.sine(M.times(0.5, angle)))),
      M.times(0.5, M.plus(M.cosine(M.times(0.5, angle)), M.sine(M.times(0.5, angle)))),
    ];

    bodies[`belt${cap}`] = {
      solids: {
        panel: {
          material: "fabric",
          color: colors.pad,
          weight: { type: "allocated" },
          shape: { type: "box", width: panelW, height: beltHeight, depth },
          origin: [M.times(-side, halfPanelW), 0, M.times(-1, halfDepth)],
          at: [seamX, 0, 0],
          turn: sideTurn,
          drawing: beltDress,
        },
      },
    };
    bodies[`${lower}Flap`] = {
      solids: {
        flap: {
          material: "fabric",
          color: colors.pad,
          weight: { type: "allocated" },
          shape: { type: "box", width: flapWidth, height, depth: pad },
          origin: [0, halfFlapH, M.times(-1, halfPad)],
          at: onSide(M.times(side, halfPanelW), 0, depth),
          turn: sideTurn,
          drawing: flapDress,
        },
      },
    };
    bodies[`rear${cap}Flap`] = {
      solids: {
        flap: {
          material: "fabric",
          color: colors.pad,
          weight: { type: "allocated" },
          shape: { type: "box", width: rearFlapWidth, height: rearFlapHeight, depth: pad },
          origin: [M.times(-side * 0.5, rearFlapWidth), halfRearH, halfPad],
          at: onSide(0, M.times(-1, halfBeltH), depth),
          turn: sideTurn,
          drawing: flapDress,
        },
      },
    };

    joints[`wrap${cap}`] = {
      type: "hinge",
      parent: "belt",
      child: `belt${cap}`,
      at: [seamX, 0, 0],
      turn: side > 0 ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
      range: [M.times(-1, beltTurn), beltBend],
    };
    joints[`hang${cap}`] = {
      type: "hinge",
      parent: `belt${cap}`,
      child: `${lower}Flap`,
      at: onSide(M.times(side, halfPanelW), 0, depth),
      turn: flapTurn,
      range: [0, flapSwing],
    };
    joints[`hangRear${cap}`] = {
      type: "hinge",
      parent: `belt${cap}`,
      child: `rear${cap}Flap`,
      at: onSide(0, M.times(-1, halfBeltH), depth),
      turn: flapTurn,
      range: [0, flapSwing],
      drive: "follower",
    };
  }

  return declareStandingBodies({
    base: "belt",
    bodies,
    joints,
    rig: {
      couplings: [
        geared("hangRearLeft", "hangLeft"),
        geared("hangRearRight", "hangRight"),
      ],
      ...(input.pressed !== undefined
        ? { materials: [{ id: "fabric", pressed: input.pressed }] }
        : {}),
    },
    totalKg: massKg,
  });
}
