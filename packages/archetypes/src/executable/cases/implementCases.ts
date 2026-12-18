import { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";
import { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** One contact's place from another point along one axis. */
function apart(
  from: string | null,
  to: string,
  along: "x" | "y" | "z",
  bound: Pick<IArchetypePromise, "equals" | "least" | "most">,
): IArchetypePromise {
  return {
    name: `${to} is at its place from ${from ?? "the origin"} along ${along}`,
    read: {
      type: "distance",
      from: from === null ? { at: {} } : { site: from },
      to: { site: to },
      along,
    },
    ...bound,
    within: 1e-9,
  };
}

/** The model spans its length along one axis. */
function reaches(along: "y" | "z"): IArchetypePromise {
  return {
    name: `the model spans its length along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: "length" } },
    within: 1e-9,
  };
}

/** A two-handed striking tool standing on its head with the handle up. */
function sledge(
  params: AutoMovieArchetypeSledgehammer.IParams,
  out: IArchetypePromise.Bound,
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeSledgehammer.create(params),
    promises: [
      reaches("y"),
      apart(null, "face", "y", { equals: 0.04 }),
      apart(null, "face", "z", { equals: out }),
    ],
  };
}

/** The facts of long implements, a lure, a hose line and a stage jacket. */
export const implementCases: Readonly<Record<string, IArchetypeCase>> = {
  "implement-sledgehammer": sledge(
    { kind: "sledgehammer", length: 0.9 },
    { read: { type: "dimension", id: "head" }, times: 0.5 },
  ),
  "implement-pickaxe": sledge({ kind: "pickaxe" }, 0.28),
  "implement-fishing-rod": {
    create: () => AutoMovieArchetypeFishingRod.create(),
    promises: [
      reaches("y"),
      apart(null, "tip", "y", {
        equals: { read: { type: "dimension", id: "length" } },
      }),
      apart(null, "grip", "y", { equals: 0.06 }),
    ],
  },
  "implement-lure": {
    create: () => AutoMovieArchetypeLure.create(),
    promises: [
      apart(null, "eye", "z", {
        equals: { read: { type: "dimension", id: "length" }, times: 0.5 },
      }),
    ],
  },
  "implement-hose-line": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypeHoseLine.create(),
    }),
    promises: [
      apart(null, "tip", "z", {
        equals: { read: { type: "dimension", id: "length" } },
      }),
      apart("tip", "nozzle", "z", { equals: -0.2 }),
      apart("tip", "bail", "z", { equals: -0.08 }),
      apart("tip", "backup", "z", { equals: -1.25 }),
    ],
  },
  "implement-stage-jacket": {
    create: () => AutoMovieArchetypeStageJacket.create(),
    promises: [
      apart("leftSleeveOpening", "leftSleeveExit", "y", {
        equals: { read: { type: "dimension", id: "sleeveLength" }, times: -1 },
      }),
      apart("rightSleeveOpening", "rightSleeveExit", "y", {
        equals: { read: { type: "dimension", id: "sleeveLength" }, times: -1 },
      }),
      apart(null, "leftSleeveOpening", "x", { least: 0.01 }),
      apart(null, "rightSleeveOpening", "x", { most: -0.01 }),
    ],
  },
};
