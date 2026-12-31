import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a vaulting pole as a round rod with grip sleeve finish, hand sites and a free-bend chain. */
export function declareVaultingPolePart(input: {
  readonly series?: "235" | "305" | "520";
  readonly length?: M;
  readonly diameter?: M;
  readonly hold?: M;
  readonly spacing?: M;
  readonly handLength?: M;
  readonly turn?: M;
  readonly links?: number;
  readonly bend?: Readonly<{
    readonly shortest?: M;
    readonly turn?: M;
    readonly longest?: M;
    readonly halvings?: number;
  }>;
  readonly massKg?: M;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
  readonly colors?: Readonly<Partial<Record<"pole", string>>>;
} = {}): IAutoMoviePartAssembly {
  const series = {
    "235": 7 * AutoMovieArchetypeUnits.FOOT + 8 * AutoMovieArchetypeUnits.INCH,
    "305": 10 * AutoMovieArchetypeUnits.FOOT,
    "520": 17 * AutoMovieArchetypeUnits.FOOT + AutoMovieArchetypeUnits.INCH,
  }[input.series ?? "235"];
  const length = input.length ?? series;
  const diameter = input.diameter ?? 0.03;
  const hold = input.hold ?? 0.1;
  const spacing = input.spacing ?? 0.45;
  const handLength = input.handLength ?? 0.1;
  const turn = input.bend?.turn ?? input.turn ?? 190;
  const shortest = input.bend?.shortest;
  const longest = input.bend?.longest ?? 0.2;
  const halvings = input.bend?.halvings ?? 5;
  const massKg = input.massKg ?? 1.5;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const top = AutoMovieArchetypeMeasure.difference(length, hold);
  const upper = AutoMovieArchetypeMeasure.difference(top, AutoMovieArchetypeMeasure.product([0.5, handLength]));
  const lower = AutoMovieArchetypeMeasure.difference(upper, spacing);
  const tip = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], SPORT_FRAMES.Y_TO_NEG_Y),
    shape: { type: "round", radius },
  });
  const topGrip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, upper, 0], SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y),
    length: handLength,
    radius,
  });
  const lowerGrip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, lower, 0], SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y),
    length: handLength,
    radius,
  });
  const shaftGrip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([0.5, length]), 0], SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y),
    length,
    radius,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    tip: AutoMovieArchetypeLocalFrame.port(tip.frame, "support"),
    topGrip: AutoMovieArchetypeLocalFrame.port(topGrip.frame, "support"),
    lowerGrip: AutoMovieArchetypeLocalFrame.port(lowerGrip.frame, "support"),
    shaftGrip: AutoMovieArchetypeLocalFrame.port(shaftGrip.frame, "support"),
  };
  const sites = { tip, topGrip, lowerGrip, shaftGrip };
  const rod = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius },
          { y: length, outer: radius },
        ],
      },
      material: "composite",
      color: input.colors?.pole ?? "#d8c23a",
      weight: { type: "allocated" },
    },
    ports,
    sites,
    drawing: input.drawing ?? SPORT_DRAWINGS.gripSleeve,
  });
  const bend: IAutoMoviePartAssembly.IFreeBend = {
    form: "free",
    part: "rod",
    bend: {
      id: "bend",
      about: { x: 1, y: 0, z: 0 },
      held: "last",
      length: top,
      ...(shortest === undefined
        ? { turn, turnPerLink: true }
        : { shortest }),
      ...(input.links === undefined ? {} : { links: input.links }),
      longest,
      halvings,
    },
  };
  const exportedSites = {
    tip: AutoMovieArchetypePart.ref("rod", "tip"),
    topGrip: AutoMovieArchetypePart.ref("rod", "topGrip"),
    lowerGrip: AutoMovieArchetypePart.ref("rod", "lowerGrip"),
    shaftGrip: AutoMovieArchetypePart.ref("rod", "shaftGrip"),
  };
  const exportedPorts = {
    base: AutoMovieArchetypePart.ref("rod", "base"),
    ...exportedSites,
  };
  if (input.links === undefined) {
    return AutoMovieArchetypePart.assemble({
      base: "rod",
      uses: { rod: AutoMovieArchetypePart.use(rod) },
      joins: {},
      ports: exportedPorts,
      sites: exportedSites,
      totalKg: massKg,
      bends: [bend],
    });
  }
  return AutoMovieArchetypePart.assemble({
    base: "rod",
    uses: { rod: AutoMovieArchetypePart.use(rod) },
    joins: {},
    ports: exportedPorts,
    sites: exportedSites,
    totalKg: massKg,
    groups: [{
      index: "link",
      count: {
        name: "links",
        value: input.links,
        least: 1,
        reason: "A vaulting pole has at least one link.",
      },
      atSecond: { bends: [bend] },
    }],
  });
}
