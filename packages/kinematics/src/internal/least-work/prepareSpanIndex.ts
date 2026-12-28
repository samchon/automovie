import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { couplingCoordinates } from "./couplingCoordinates";
import { frameUnknowns } from "./frameUnknowns";
import { prepareHeldReads } from "./prepareHeldReads";

/** Statements that ask something of a pose. What the others do is in the curves already. */
const ASKING: ReadonlySet<string> = new Set([
  "relation",
  "coupling",
  "goal",
  "path",
  "keys",
  "lock",
  "meeting",
  "base",
]);

/** Statements that make another body of one, or move what others ask. */
const CHANGING: ReadonlySet<string> = new Set([
  "replace",
  "cut",
  "shape",
  "manner",
]);

/** Index what can affect each unknown, retaining statement priority for the shared text. */
export function prepareSpanIndex(props: AutoMovieKinematicsWorkSharing.IProps) {
  const { staging, reads: { roots, statements } } = props;
  const changing = new Map<number, number[]>();
  const asking = new Map<number, number[]>();
  const bases = new Map<number, IAutoMovieResolvedStatement[]>();
  const ties = new Map<number, number[][]>();
  for (const [number, one] of staging.statements.entries()) {
    const { type } = one.statement;
    if (type === "base") append(bases, one.bodies[0]!, one);
    if (CHANGING.has(type)) {
      for (const body of one.bodies) append(changing, body, number);
      continue;
    }
    if (type !== "addition" && !ASKING.has(type)) continue;
    const parts = type === "addition"
      ? one.frames.flatMap((frame) => frameUnknowns(staging, frame))
      : statements[number]!.unknowns;
    for (const part of parts)
      for (const key of unknownNumbers(roots, part)) append(asking, key, number);
  }
  for (const [body, { rig }] of staging.bodies.entries()) {
    const first = roots[body]! + 1;
    const groups = [
      ...rig.couplings.map((coupling) => couplingCoordinates(rig, coupling)),
      ...rig.shares.map((share) => Array.from(share.coordinates)),
      ...rig.coordinates.flatMap(({ by }, i) => by === null ? [] : [[i, by.coordinate]]),
    ];
    for (const group of groups) {
      const keys = group.map((coordinate) => first + coordinate);
      for (const key of keys) append(ties, key, keys);
    }
  }
  return { changing, changingTypes: CHANGING, asking, bases, ties, held: prepareHeldReads(props) };

  function append<T>(map: Map<number, T[]>, key: number, item: T): void {
    const list = map.get(key);
    if (list === undefined) map.set(key, [item]);
    else list.push(item);
  }
}
