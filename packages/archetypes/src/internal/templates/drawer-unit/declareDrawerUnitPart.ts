import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDrawerUnit } from "../../../templates/furniture/AutoMovieArchetypeDrawerUnit";
import type { M } from "./M";
import type { Member } from "./Member";
import type { Site } from "./Site";
import type { Solid } from "./Solid";
import { assemble } from "./assemble";
import { block } from "./block";
import { facing } from "./facing";
import { pad } from "./pad";
import { share } from "./share";

interface Params {
  readonly kind?: "chest" | "filingCabinet";
  readonly model?: string;
  readonly drawers?: number;
  readonly width?: M;
  readonly height?: M;
  readonly depth?: M;
  readonly travel?: M;
  readonly slideLength?: M;
  readonly mass?: number;
}
const INCH = 0.0254;
const MODEL_TRAVEL: Readonly<Record<string, number>> = {
  "3832-E12": 12 * INCH, "3832-E14": 14 * INCH, "3832-E16": 16 * INCH,
};

export function declareDrawerUnitPart(params: AutoMovieArchetypeDrawerUnit.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const kind = p.kind ?? "chest";
  const filing = kind === "filingCabinet";
  const width: M = p.width ?? (filing ? 15 * INCH : 0.75);
  const height: M = p.height ?? (filing ? 52 * INCH : 0.9);
  const depth: M = p.depth ?? (filing ? 25 * INCH : 0.45);
  const travel: M = p.travel ?? (filing ? 23.5 * INCH : MODEL_TRAVEL[p.model ?? "3832-E14"] ?? 14 * INCH);
  const drawers = p.drawers ?? (filing ? 4 : 3);
  const leaf = 0.042;
  const x = mul(0.5, width);
  const z = mul(0.5, depth);
  const face = add(z, leaf);
  const below = 0;
  const pitch = quotient(sub(height, below), drawers);
  const members: Record<string, Member> = {};
  const solids: Record<string, Solid> = {
    sideLeft: block("birch", [neg(x), 0, neg(z)], [add(neg(x), 0.02), height, z], { weight: share(3), color: "#8a6a4a" }),
    sideRight: block("birch", [sub(x, 0.02), 0, neg(z)], [x, height, z], { weight: share(3), color: "#8a6a4a" }),
    back: block("birch", [neg(x), 0, neg(z)], [x, height, add(neg(z), 0.02)], { weight: share(3), color: "#8a6a4a" }),
  };
  const sites: Record<string, Site> = {
    push: pad([depth, height], [x, mul(0.5, height), 0], facing("+x")),
    top: pad([width, depth], [0, height, 0], facing("+y"), {}, "top"),
  };
  for (let bay = 1; bay <= drawers; bay++) {
    const middle = add(below, mul(sub(bay, 0.5), pitch));
    const pullZ = sub(face, 0.006);
    const drawerSites = {
      [`pull${bay}`]: pad([0.03, 0.03], [0, middle, pullZ], facing("+z")),
    };
    members[`drawer${bay}`] = {
      joint: { type: "slide", at: [0, middle, face], turn: facing("+z"), range: [0, travel] },
      solids: {
        front: block("birch", [add(neg(x), 0.01), add(sub(middle, mul(0.5, pitch)), 0.01), z], [sub(x, 0.01), sub(add(middle, mul(0.5, pitch)), 0.01), face], { weight: share(3), color: "#8a6a4a" }),
      },
      sites: drawerSites,
    };
    members[`slide${bay}`] = {
      joint: { type: "slide", at: [0, middle, face], turn: facing("+z"), range: [0, mul(0.5, travel)], drive: "follower" },
      solids: {},
    };
  }
  return assemble({
    members: { body: { solids, sites }, ...members },
    pairs: [],
    couplings: Array.from({ length: drawers }, (_, i) => following(`slide${i + 1}`, `drawer${i + 1}`, 0.5)),
    totalKg: p.mass ?? (filing ? 50 : 35),
  });
}

function following(follower: string, leader: string, factor: number) {
  return {
    type: "sum" as const,
    id: `${follower}Follows`,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: -factor },
    ],
    range: { least: 0, most: 0 },
  };
}
function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function mul(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return mul(-1, a); }
function quotient(a: M, b: M): M { return { operator: "/", left: a, right: b }; }
