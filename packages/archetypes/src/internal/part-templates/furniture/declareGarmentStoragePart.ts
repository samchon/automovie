import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeGarmentStorage } from "../../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { difference } from "../../authored-measures/difference";
import { nonzero } from "../../authored-measures/nonzero";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMechanism } from "../mechanism/IPartMechanism";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { beamSolid } from "../mechanism/beamSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { wireArc } from "../mechanism/wireArc";

type Dimension = Exclude<AutoMovieArchetypeGarmentStorage.Dimension, "mass">;
type Size = Readonly<Record<Dimension, PartMeasure>>;

/** Declare a shaped clothes hanger, or a garment rack on two feet. */
export function declareGarmentStoragePart(
  params: AutoMovieArchetypeGarmentStorage.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "clothesHanger", build: own, mass, drawings, ...stated } = params;
  const { mass: usual, ...reference } = AutoMovieArchetypeGarmentStorage.REFERENCE[kind];
  const size: Size = sized<Dimension>(
    { shoulderStock: times(1.7, stated.stock ?? AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger.stock), ...reference },
    stated,
  );
  return declareMechanismPart({
    ...(kind === "clothesHanger"
      ? hanger(size, { ...AutoMovieArchetypeGarmentStorage.BUILD, ...own })
      : { members: { body: rack(size) }, pairs: [["leftPost", "rightPost"]] as const }),
    totalKg: mass ?? usual,
    drawings,
  });
}

/** Two sloping arms over a trouser bar, under a hook whose curl opens toward `-X`. */
function hanger(
  size: Size,
  { arm, support }: AutoMovieArchetypeGarmentStorage.IHangerBuild,
): Pick<IPartMechanism, "members" | "groups" | "counts" | "pairs"> {
  const { width, height, thickness, stock, hookRadius } = size;
  const half: PartMeasure = times(0.5, width);
  const barY: PartMeasure = times(0.5, stock);
  const wire: PartMeasure = times(0.5, size.hookWire);
  const joint: PartMeasure = minus(height, size.hookHeight);
  const curl: PartMeasure = minus(height, hookRadius, wire);
  const drop: PartMeasure = minus(joint, barY);
  const place = (sign: 1 | -1, out: PartMeasure, fall: PartMeasure): PartPoint => [
    times(sign, times(out, half)),
    minus(joint, times(fall, drop)),
    0,
  ];
  const tall = (share: Readonly<{ joint: number; tip: number }>): PartMeasure =>
    plus(times(share.joint, size.shoulderStock), times(share.tip, stock));
  const solids: Record<string, IPartSolid> = {
    trouserBar: tubeSolid(
      "beech",
      [barY, 0],
      minus(width, times(2, stock)),
      [minus(stock, half), barY, 0],
      { turn: facing("+x"), ...heft(0.03) },
    ),
    neck: barSolid("steel", [wire, 0], [0, joint, 0], [hookRadius, curl, 0], heft(0.004)),
    curl: wireArc(
      "steel",
      hookRadius,
      wire,
      [0, curl, 0],
      facing("-z", "+x"),
      { from: 0, to: 180 },
      heft(0.004),
    ),
  };
  const sites: Record<string, IPartContact> = {
    hook: padContact(
      [size.hookWire, size.hookWire],
      [0, minus(plus(curl, hookRadius), wire), 0],
      facing("-y"),
    ),
    trouserBar: gripContact(
      minus(width, times(4, stock)),
      barY,
      [0, barY, 0],
      facing("+y", "+x"),
    ),
  };
  const groups = arm.slice(1).map((outer, index): IAutoMoviePartAssembly.IGroup => {
    const inner: AutoMovieArchetypeGarmentStorage.IArmSection = arm[index]!;
    const deep: PartMeasure = times(0.5, plus(tall(inner), tall(outer)));
    const run: PartMeasure = times(minus(outer.out, inner.out), half);
    const fall: PartMeasure = times(minus(outer.fall, inner.fall), drop);
    const shoulders: Record<string, IPartMember> = {};
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      solids[`${side}Arm${index}`] = beamSolid(
        "beech",
        [deep, thickness],
        place(sign, outer.out, outer.fall),
        place(sign, inner.out, inner.fall),
        heft(0.01),
      );
      shoulders[`${side}Arm`] = {
        mount: {
          at: place(sign, times(0.5, plus(inner.out, outer.out)), times(0.5, plus(inner.fall, outer.fall))),
          turn: { out: [times(sign, fall), run, 0], along: [run, times(times(-1, sign), fall), 0] },
        },
        sites: {
          [`${side}Shoulder`]: padContact(
            [run, thickness],
            [0, times(0.5, deep), 0],
            facing("+y"),
          ),
        },
      };
    }
    return {
      index: "span",
      enabled: difference<never>(1, nonzero<never>(difference<never>(support, index))),
      count: { name: "span", value: 1, least: 1, reason: "One span supports both shoulders." },
      atFirst: memberGroup({
        members: { body: {}, ...shoulders },
        pairs: [["leftShoulder", "rightShoulder"]],
      }),
    };
  });
  return {
    members: { body: { solids, sites } },
    pairs: [],
    groups,
    counts: {
      arm: { count: arm.length, least: 2, reason: "Two arm sections bound a span." },
      support: {
        count: support,
        least: 0,
        most: arm.slice(2).length,
        reason: "The shoulder support names a span between adjacent sections.",
      },
    },
  };
}

/** A rail between two posts on feet, over a lower rail that ties them. */
function rack(size: Size): IPartMember {
  const { width, height, depth, postDiameter } = size;
  const radius: PartMeasure = times(0.5, postDiameter);
  const bar: PartMeasure = times(0.5, size.railDiameter);
  const x: PartMeasure = minus(times(0.5, width), radius);
  // The rails end on the axes of the posts, the upper one in their heads.
  const top: PartMeasure = minus(height, radius);
  const sides = (at: (across: PartMeasure) => PartPoint) => ({
    copies: { left: at(x), right: at(times(-1, x)) },
  });
  const rail = (y: PartMeasure): IPartSolid =>
    tubeSolid("steel", [bar, 0], times(2, x), [times(-1, x), y, 0], {
      turn: facing("+x"),
      ...heft(0.8),
    });
  const post = (sign: 1 | -1): IPartContact =>
    gripContact(
      minus(height, times(2, postDiameter)),
      radius,
      [times(sign, x), times(0.5, height), 0],
      facing("+z", "+y"),
    );
  return {
    solids: {
      post: tubeSolid("steel", [radius, 0], height, [0, 0, 0], {
        ...sides((across) => [across, 0, 0]),
        ...heft(1.2),
      }),
      foot: tubeSolid("steel", [radius, 0], depth, [0, 0, 0], {
        turn: facing("+z"),
        ...sides((across) => [across, radius, times(-0.5, depth)]),
        ...heft(0.5),
      }),
      rail: rail(top),
      lowerRail: rail(size.lowerRailHeight),
    },
    sites: {
      rail: gripContact(minus(width, times(2, postDiameter)), bar, [0, top, 0], facing("+y", "+x")),
      leftPost: post(1),
      rightPost: post(-1),
    },
  };
}
