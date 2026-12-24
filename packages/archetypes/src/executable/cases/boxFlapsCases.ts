import { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";

const CARTON = { width: 0.43, height: 0.33, depth: 0.36, mass: 0.6 };
const FLAPS = { board: 0.004, minorReach: 0.17 };

/** What a packer needs of a carton whose top flaps open. */
export const boxFlapsCases: Readonly<Record<string, IArchetypeCase>> = {
  "box-flaps-shut": {
    create: () => AutoMovieArchetypeBox.create({ ...CARTON, flaps: FLAPS }, 1),
    promises: [
      RESTING_PROMISE, spanPromise("y", "height"), facingPromise("frontFlapEdge", "z", 180), facingPromise("backFlapEdge", "z", 0), facingPromise("leftFlapEdge", "x", 180), facingPromise("rightFlapEdge", "x", 0),
      { name: "the outer flaps meet at the seam", read: { type: "distance", from: { site: "frontFlapEdge" }, to: { site: "backFlapEdge" }, along: "z" }, equals: 0 },
      { name: "the inner flaps lie apart", read: { type: "gap", from: ["leftFlap"], to: ["rightFlap"] }, least: 0.08 },
      { name: "the hands take the sides at half height", read: { type: "distance", from: { at: {} }, to: { site: "leftGrip" }, along: "y" }, equals: { read: { type: "dimension", id: "height" }, times: 0.5 } },
      { name: "fingers pinch the board's thickness", read: { type: "size", site: "frontFlapEdge", of: "aperture" }, equals: { read: { type: "extent", parts: ["frontFlap"], along: "y" } } },
    ],
  },
  "box-flaps-open": {
    create: () => AutoMovieArchetypeBox.create({ ...CARTON, flaps: FLAPS }, 1),
    state: travelEndState({ frontFlap: "travel", backFlap: "travel", leftFlap: "travel", rightFlap: "travel" }),
    promises: [
      RESTING_PROMISE,
      { name: "the front flap lies open to the front", read: { type: "distance", from: { at: {} }, to: { site: "frontFlapEdge" }, along: "z" }, equals: { read: { type: "dimension", id: "depth" } } },
      { name: "the back flap lies open to the back", read: { type: "distance", from: { at: {} }, to: { site: "backFlapEdge" }, along: "z" }, equals: { read: { type: "dimension", id: "depth" }, times: -1 } },
      { name: "the left flap lies open to the left", read: { type: "distance", from: { at: {} }, to: { site: "leftFlapEdge" }, along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: 0.5, plus: { read: { type: "dimension", id: "minorReach" } } } },
      { name: "the right flap lies open to the right", read: { type: "distance", from: { site: "rightFlapEdge" }, to: { at: {} }, along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: 0.5, plus: { read: { type: "dimension", id: "minorReach" } } } },
      { name: "a hand reaches in", read: { type: "crossings", from: { at: { y: 0.1 } }, to: { at: { y: 1 } } }, equals: 0 },
    ],
  },
  "box-flaps-with-side-handles": {
    create: () => AutoMovieArchetypeBox.create({ ...CARTON, sideHandles: true, flaps: FLAPS }, 1),
    promises: [
      RESTING_PROMISE,
      { name: "the side bars stand at half the walls' height", read: { type: "distance", from: { at: {} }, to: { site: "leftGrip" }, along: "y" }, equals: { read: { type: "extent", parts: ["box"], along: "y" }, times: 0.5 } },
    ],
  },
  "box-flaps-reach-past-half-width": {
    create: () => AutoMovieArchetypeBox.create({ ...CARTON, flaps: { board: 0.004, minorReach: 0.3 } }, 1),
    faults: "The inner flaps do not meet across the width.",
  },
  "box-flaps-taller-than-the-walls": {
    create: () => AutoMovieArchetypeBox.create({ ...CARTON, height: 0.015, flaps: FLAPS }, 1),
    faults: "The walls stand taller than the boards over and under them.",
  },
  "box-flaps-over-no-hollow": {
    create: () => AutoMovieArchetypeBox.create({ ...CARTON, depth: 0.015, flaps: FLAPS }, 1),
    faults: "The walls stand apart around the hollow.",
  },
  "box-taped-is-hollow": {
    create: () => AutoMovieArchetypeBox.create({ ...CARTON }, 1),
    promises: [
      RESTING_PROMISE, spanPromise("x", "width"), spanPromise("y", "height"), spanPromise("z", "depth"),
      { name: "the carton is empty from its floor to its top", read: { type: "crossings", from: { at: { y: 0.005 } }, to: { at: { y: 0.325 } } }, equals: 0 },
      { name: "a board closes the top", read: { type: "crossings", from: { at: { y: 0.2 } }, to: { at: { y: 1 } } }, least: 1 },
      { name: "the carton is empty between its sides", read: { type: "crossings", from: { at: { x: -0.21, y: 0.2 } }, to: { at: { x: 0.21, y: 0.2 } } }, equals: 0 },
    ],
  },
  "box-taped-own-build": {
    create: () => AutoMovieArchetypeBox.create({ width: 0.6, height: 0.4, depth: 0.5, mass: 1.4, sideHandles: true, build: { board: 0.007, bar: { radius: 0.012, length: 0.14, stand: 0.05, mount: 0.008 } } }, 1),
    promises: [
      RESTING_PROMISE, spanPromise("x", "width", ["box"]), spanPromise("y", "height"), spanPromise("z", "depth"),
      { name: "the floor is the author's board", read: { type: "extent", parts: ["boxFloor"], along: "y" }, equals: 0.007 },
      { name: "a hand closes round the author's bar", read: { type: "size", site: "leftGrip", of: "aperture" }, equals: 0.024 },
      { name: "the bar stands off the wall as its author set it", read: { type: "distance", from: { parts: ["box"], align: { x: "max" } }, to: { site: "leftGrip" }, along: "x" }, equals: 0.05 },
    ],
  },
};
