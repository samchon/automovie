import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
import { layBody } from "../part-templates/layBody";
import { placedPort } from "../part-templates/placedPort";
import { roundRod } from "../part-templates/roundRod";
import { STARTING_GATE_REFERENCE } from "../track-apparatus/STARTING_GATE_REFERENCE";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * Two beams over a row of partitions, each between a front and a rear post.
 *
 * Between two partitions hang two front leaves, which open together, and one rear door. Each
 * hinge lies on the face that its leaf opens to, so an open one stands beside its post.
 */
export function declareStartingGatePart(
  input: AutoMovieArchetypeStartingGate.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    stalls: stated = 14,
    pitch = STARTING_GATE_REFERENCE.pitch,
    depth = 2.6,
    height = 2.6,
    doorHeight = 1.2,
    doorFoot = 0.3,
    partition = 0.08,
    leafThickness = 0.03,
    swing = STARTING_GATE_REFERENCE.swing,
    massKg = 3500,
  } = input;
  const count = {
    name: "stalls", value: stated, least: 1,
    reason: "The gate starts at least one runner.",
  };
  const stalls = { dimension: "{stall.count}" };
  const colors = { ...TRACK_COLORS.startingGate, ...input.colors };
  const dress = (piece: string) => dressOf(TRACK_DRESSES.startingGate, piece);
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const clear: Measure = MEASURE.less(pitch, partition);
  const middle: Measure = MEASURE.plus(doorFoot, MEASURE.times(0.5, doorHeight));
  const thin: Measure = MEASURE.times(0.5, leafThickness);
  const rear: Measure = MEASURE.times(-1, depth);
  const ends = [["front", 0], ["rear", rear]] as const;
  const partitionRow = (k: Measure, total: Measure, suffix: string) => {
    const x = MEASURE.times(MEASURE.less(k, MEASURE.times(0.5, total)), pitch);
    const row: Record<string, IStandingBodies.Solid> = {
      [`partition${suffix}`]: {
        ...steel,
        color: colors.partition,
        shape: { type: "box", width: partition, height: doorHeight, depth },
        at: [x, middle, MEASURE.times(-0.5, depth)],
        drawing: dress("partition"),
      },
    };
    for (const [end, z] of ends)
      row[`${end}Post${suffix}`] = {
        ...steel,
        color: colors.frame,
        shape: roundRod(height, MEASURE.times(0.5, partition)),
        at: [x, 0, z],
        drawing: dress(`post-${end}`),
      };
    return row;
  };
  const beams = (total: Measure) => {
    const row: Record<string, IStandingBodies.Solid> = {};
    for (const [end, z] of ends)
      row[`${end}Beam`] = {
        ...steel,
        color: colors.frame,
        shape: {
          type: "box", width: MEASURE.plus(MEASURE.times(total, pitch), partition),
          height: partition, depth: partition,
        },
        at: [0, MEASURE.less(height, MEASURE.times(0.5, partition)), z],
        drawing: dress(`beam-${end}`),
      };
    return row;
  };
  /** A leaf that hangs at `side` of the middle of a stall and turns about its outer edge. */
  const hang = (
    name: string,
    piece: string,
    width: Measure,
    at: IStandingBodies.Point,
    side: 1 | -1,
    face: 1 | -1,
    drive?: "follower",
  ): IAutoMoviePartAssembly.IGroupBody => {
    const leaf = `${name}Leaf`;
    const port = `joint/${name}`;
    const hinge = {
      at: [
        MEASURE.plus(at[0], MEASURE.times(MEASURE.times(0.5, side), width)),
        at[1],
        MEASURE.plus(at[2], MEASURE.times(face, thin)),
      ],
      turn: side === face ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
    } as const;
    const laid = layBody(leaf, {
      solids: {
        leaf: {
          ...steel,
          color: colors.door,
          shape: { type: "box", width, height: doorHeight, depth: leafThickness },
          at,
          drawing: dress(piece),
        },
      },
      sites: {
        [name]: {
          at: [at[0], at[1], MEASURE.less(at[2], thin)],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          surface: { type: "rectangle", width, depth: doorHeight },
        },
      },
    }, { [port]: placedPort({ ...hinge, accepts: "base" }) });
    return {
      uses: laid.uses,
      childPorts: { gate: { [port]: placedPort(hinge) } },
      ports: laid.ports,
      sites: laid.sites,
      joins: {
        ...laid.joins,
        [name]: {
          type: "hinge", from: AutoMovieArchetypePart.ref("gate", port), to: AutoMovieArchetypePart.ref(leaf, port),
          range: [0, swing], ...(drive && { drive }),
        },
      },
      controls: { [name]: { joint: name } },
      ...(drive && { rig: { couplings: [followingJoint(name, "door0", 1)] } }),
    };
  };
  const k = { dimension: "{stall}" };
  const x = MEASURE.times(MEASURE.less(k, MEASURE.times(0.5, MEASURE.less(stalls, 1))), pitch);
  const door = (side: 1 | -1, drive?: "follower") => hang(
    "door{leaf.flat}", side === -1 ? "leafLeft" : "leafRight", MEASURE.times(0.5, clear),
    [MEASURE.plus(x, MEASURE.times(MEASURE.times(0.25, side), clear)), middle, 0], side, 1, drive,
  );
  const pair = (drive?: "follower"): IAutoMoviePartAssembly.IGroup => ({
    index: "leaf",
    count: { name: "leaves", value: 2, least: 2, reason: "A stall has two front leaves." },
    atFirst: door(-1, drive),
    atLast: door(1, "follower"),
  });
  const gate = declareStandingBodies({
    base: "gate",
    bodies: {
      gate: {
        solidGroups: [{
          index: "stall", count, extra: 1,
          solids: partitionRow(k, stalls, "{stall}"),
          atFirst: beams(stalls),
        }, {
          index: "stall", count,
          sites: {
            "stall{stall}": {
              at: [x, 0, MEASURE.times(-0.5, depth)],
              surface: { type: "rectangle", width: clear, depth },
            },
          },
        }],
      },
    },
    totalKg: massKg,
  });
  // A refused row leaves the two ends joined by the first partition.
  const bare = layBody("gate", { solids: { ...beams(0), ...partitionRow(0, 0, "0") } }, {});
  const { gate: _frame, ...standing } = bare.uses;
  return {
    ...gate,
    groups: [...(gate.groups ?? []), {
      index: "stall", count,
      each: hang("rear{stall}", "rear-leaf", clear, [x, middle, rear], 1, -1),
      atFirst: { groups: [pair()] },
      afterFirst: { groups: [pair("follower")] },
      empty: { uses: standing, joins: bare.joins, childPorts: { gate: bare.framePorts } },
    }],
  };
}
