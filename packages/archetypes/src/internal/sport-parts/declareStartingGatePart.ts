import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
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
  const stalls: number = builtCount(stated, 1);
  const colors = { ...TRACK_COLORS.startingGate, ...input.colors };
  const dress = (piece: string) => dressOf(TRACK_DRESSES.startingGate, piece);
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const clear: Measure = M.less(pitch, partition);
  const middle: Measure = M.plus(doorFoot, M.times(0.5, doorHeight));
  const thin: Measure = M.times(0.5, leafThickness);
  const rear: Measure = M.times(-1, depth);
  const ends = [["front", 0], ["rear", rear]] as const;
  const solids: Record<string, IStandingBodies.Solid> = {};
  const sites: Record<string, IStandingBodies.ISite> = {};
  const bodies: Record<string, IStandingBodies.IBody> = { gate: { solids, sites } };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  for (const [end, z] of ends)
    solids[`${end}Beam`] = {
      ...steel,
      color: colors.frame,
      shape: {
        type: "box",
        width: M.plus(M.times(stalls, pitch), partition),
        height: partition,
        depth: partition,
      },
      at: [0, M.less(height, M.times(0.5, partition)), z],
      drawing: dress(`beam-${end}`),
    };
  for (let k = 0; k <= stalls; ++k) {
    const x: Measure = M.times(k - stalls / 2, pitch);
    solids[`partition${k}`] = {
      ...steel,
      color: colors.partition,
      shape: { type: "box", width: partition, height: doorHeight, depth },
      at: [x, middle, M.times(-0.5, depth)],
      drawing: dress("partition"),
    };
    for (const [end, z] of ends)
      solids[`${end}Post${k}`] = {
        ...steel,
        color: colors.frame,
        shape: roundRod(height, M.times(0.5, partition)),
        at: [x, 0, z],
        drawing: dress(`post-${end}`),
      };
  }
  /** A leaf that hangs at `side` of the middle of a stall and turns about its outer edge. */
  const hang = (
    name: string,
    piece: string,
    width: Measure,
    at: IStandingBodies.Point,
    side: 1 | -1,
    face: 1 | -1,
    drive?: "follower",
  ): void => {
    bodies[`${name}Leaf`] = {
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
          at: [at[0], at[1], M.less(at[2], thin)],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          surface: { type: "rectangle", width, depth: doorHeight },
        },
      },
    };
    joints[name] = {
      type: "hinge",
      parent: "gate",
      child: `${name}Leaf`,
      at: [
        M.plus(at[0], M.times(0.5 * side, width)),
        at[1],
        M.plus(at[2], M.times(face, thin)),
      ],
      // A positive turn takes the free edge to the side of the hinge.
      turn: side * face > 0 ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
      range: [0, swing],
      ...(drive !== undefined ? { drive } : {}),
    };
  };
  const followers: string[] = [];
  for (let k = 0; k < stalls; ++k) {
    const x: Measure = M.times(k - (stalls - 1) / 2, pitch);
    for (const [side, piece, number] of [[-1, "leafLeft", 2 * k], [1, "leafRight", 2 * k + 1]] as const) {
      const name: string = `door${number}`;
      if (number > 0) followers.push(name);
      hang(
        name,
        piece,
        M.times(0.5, clear),
        [M.plus(x, M.times(0.25 * side, clear)), middle, 0],
        side,
        1,
        number > 0 ? "follower" : undefined,
      );
    }
    hang(`rear${k}`, "rear-leaf", clear, [x, middle, rear], 1, -1);
    sites[`stall${k}`] = {
      at: [x, 0, M.times(-0.5, depth)],
      surface: { type: "rectangle", width: clear, depth },
    };
  }
  return declareStandingBodies({
    counts: {
      stalls: { count: stated, least: 1, reason: "The gate starts at least one runner." },
    },
    base: "gate",
    bodies,
    joints,
    totalKg: massKg,
    rig: { couplings: followers.map((name) => followingJoint(name, "door0", 1)) },
  });
}
