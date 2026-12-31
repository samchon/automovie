import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { IStandingFittings } from "../../vehicle-structures/IStandingFittings";
import { STANDING_BUILD } from "../../vehicle-structures/STANDING_BUILD";
import { STANDING_COLORS } from "../../vehicle-structures/STANDING_COLORS";
import { vehicleCopies } from "../vehicleCopies";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { product } from "../mechanism/product";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { tubeSolid } from "../mechanism/tubeSolid";

type E = IAutoMovieModelDeclaration.IExpression<string>;

/** Thickness of the steel tube of a handrail, metres. */
const TUBE: number = 0.002;

/**
 * An overhead rail along a vehicle, held from the ceiling at both ends and between every two of the
 * straps that swing sideways about it.
 */
export function standingRail(
  rail: Readonly<{
    x: PartMeasure;
    start: PartMeasure;
    end: PartMeasure;
    height: PartMeasure;
    ceiling: PartMeasure;
    radius: PartMeasure;
    fittings: IStandingFittings;
  }>,
): Readonly<{
  solids: Readonly<Record<string, IPartSolid>>;
  sites: Readonly<Record<"overheadRail", IPartContact>>;
  groups: readonly IAutoMoviePartAssembly.IGroup[];
}> {
  const { x, start, end, height, ceiling, radius, fittings } = rail;
  const { straps: stated, build } = fittings;
  const colors = { ...STANDING_COLORS, ...fittings.colors };
  const count = { name: "straps", value: stated, least: 1, reason: "Passengers hold on to a strap." };
  const { strap } = { ...STANDING_BUILD, ...build };
  const { drop, bar, half, shoulder, top, crown, band, collar } = strap;
  const step: E = AutoMovieArchetypeMeasure.ratio(minus(end, start), stated);
  const outer: E = plus(plus(radius, collar.fit), collar.wall);
  const grasp: E = minus(height, drop);
  const index: E = { dimension: "{strap}" };
  const z: E = plus(start, product(plus(index, 0.5), step));
  const loop = (up: E, along: E): readonly [E, E, E] => [x, plus(grasp, up), plus(z, along)];
  const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);
  const anchor = (xyz: readonly [E, E, E]) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });
  const absMatter = { ...AutoMovieArchetypeMatter.shared("abs"), color: colors.straps };
  const nylonMatter = { ...AutoMovieArchetypeMatter.shared("nylon"), color: colors.straps };

  const pendKey = "strapPendulum{strap.number}";
  const gripKey = "strapGrip{strap.number}";
  const pivotFrame = AutoMovieArchetypeLocalFrame.facing([x, height, z], [0, 0, 1], [1, 0, 0]);
  const bandHeight: E = minus(minus(minus(drop, top), radius), collar.fit);
  const bandY: E = times(0.5, minus(minus(plus(plus(grasp, top), height), radius), collar.fit));
  const collarAt = AutoMovieArchetypeLocalFrame.facing([x, height, minus(z, times(0.5, collar.length))], [0, 0, 1], [1, 0, 0]);

  const strapUses: Record<string, IAutoMoviePartUse> = {
    [pendKey]: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(
        {
          root: AutoMovieArchetypeLocalFrame.port(pivotFrame, "base"),
          origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "support"),
          collarAt: AutoMovieArchetypeLocalFrame.port(collarAt, "support"),
          bandAt: AutoMovieArchetypeLocalFrame.port(idFrame([x, bandY, z]), "support"),
          [gripKey]: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([x, grasp, z], [0, 1, 0], [0, 0, 1]), "both"),
        },
        {
          [gripKey]: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing([x, grasp, z], [0, 1, 0], [0, 0, 1]),
            length: times(2, minus(half, bar)),
            radius: bar,
          }),
        },
      ),
    ),
    [`${pendKey}-collar`]: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...absMatter, shape: { type: "tube", stations: [{ y: 0, outer, inner: plus(radius, collar.fit) }, { y: collar.length, outer, inner: plus(radius, collar.fit) }] } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      }),
    ),
    [`${pendKey}-band`]: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...nylonMatter, shape: { type: "box", width: band.width, height: bandHeight, depth: band.depth } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      }),
    ),
  };
  const strapJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    [pendKey]: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", `${pendKey}Mount`),
      AutoMovieArchetypePart.ref(pendKey, "root"),
      [times(-1, strap.swing), strap.swing],
    ),
    [`${pendKey}-collar`]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "collarAt"), AutoMovieArchetypePart.ref(`${pendKey}-collar`, "origin")),
    [`${pendKey}-band`]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "bandAt"), AutoMovieArchetypePart.ref(`${pendKey}-band`, "origin")),
  };
  const bars: readonly (readonly [string, readonly [E, E, E], readonly [E, E, E]])[] = [
    ["bar", loop(0, times(-1, half)), loop(0, half)],
    ["front", loop(0, half), loop(shoulder, half)],
    ["rear", loop(0, times(-1, half)), loop(shoulder, times(-1, half))],
    ["frontShoulder", loop(shoulder, half), loop(top, crown)],
    ["rearShoulder", loop(shoulder, times(-1, half)), loop(top, times(-1, crown))],
    ["crown", loop(top, times(-1, crown)), loop(top, crown)],
  ];
  for (const [name, from, to] of bars) {
    const id = `${pendKey}-${name}`;
    strapUses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...absMatter, shape: { type: "strut", from: anchor(from), to: anchor(to), radius: bar } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      }),
    );
    strapJoins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "origin"), AutoMovieArchetypePart.ref(id, "origin"));
  }

  return {
    solids: {
      overheadRail: tubeSolid("steel", [radius, minus(radius, TUBE)], minus(end, start), [x, height, start], {
        turn: facing("+z"),
        color: colors.rail,
      }),
      stay: tubeSolid("steel", [radius, minus(radius, TUBE)], minus(ceiling, height), [x, height, start], {
        copies: {},
        color: colors.rail,
      }),
    },
    sites: {
      overheadRail: gripContact(
        minus(end, start),
        radius,
        [x, height, times(0.5, plus(start, end))],
        facing("-y", "+z"),
      ),
    },
    groups: [
      {
        index: "stay",
        count,
        extra: 1,
        each: vehicleCopies("stay{stay}", { stay: [x, height, plus(start, times({ dimension: "{stay}" }, step))] }),
      },
      {
        index: "strap",
        count,
        each: {
          uses: strapUses,
          joins: strapJoins,
          childPorts: { body: { [`${pendKey}Mount`]: AutoMovieArchetypeLocalFrame.port(pivotFrame, "support") } },
          ports: { [gripKey]: AutoMovieArchetypePart.ref(pendKey, gripKey) },
          sites: { [gripKey]: AutoMovieArchetypePart.ref(pendKey, gripKey) },
          controls: { [pendKey]: { joint: pendKey } },
        },
      },
    ],
  };
}
