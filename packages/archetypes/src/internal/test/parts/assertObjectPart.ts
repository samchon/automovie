import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPartFixture } from "../archetypes/IPartFixture";
import { assertDrawnExtent } from "../archetypes/assertDrawnExtent";
import { assertTriple } from "../archetypes/assertTriple";
import { openPartFixture } from "../archetypes/openPartFixture";
import { requireArchetypeFixture } from "../archetypes/requireArchetypeFixture";
import { portSites } from "./portSites";

/** What a test knows of an object from its source. */
export interface IObjectExpectation {
  /** Mass of the whole object, kilograms. */
  readonly kg: number;

  /** Width, height and depth of what is drawn at rest, metres; the axes left out are not checked. */
  readonly size?: readonly [number | undefined, number | undefined, number | undefined];

  /** Tolerance of `size`, metres; a micrometre when absent. */
  readonly tolerance?: number;

  /** Height of its lowest point, metres; 0 when absent, as it stands on the origin. */
  readonly foot?: number;

  /** Values of other controls that a control needs before it can move. */
  readonly after?: Readonly<Record<string, Readonly<Record<string, number>>>>;

  /** Controls that carry no site, whose own joint has to move. */
  readonly bare?: readonly string[];
}

/** A site may stand on a skin or a cord whose thickness is not in the solid, metres. */
const SITE_REACH: number = 0.005;

/**
 * Check what holds for every object that stands on the origin.
 *
 * - Both details have the stated mass and the same places.
 * - It stands on the ground, and every site lies on it.
 * - Each control that moves by itself reaches both its limits and carries a site with it,
 *   except one that is told to be bare.
 */
export function assertObjectPart(
  part: IAutoMoviePartAssembly,
  expected: IObjectExpectation,
): void {
  const ported: IAutoMoviePartAssembly = portSites(part);
  const fixture: IPartFixture = openPartFixture({
    low: { part: ported, detail: "low" },
    high: { part: ported, detail: "high" },
  });
  try {
    assertDrawnExtent(fixture, "low", "high");
    const names: readonly string[] = fixture.sites("low");
    assert.deepEqual(fixture.sites("high"), names);
    const declaredSites = new Set<string>();
    for (const [name, site] of Object.entries(ported.sites ?? {})) {
      if (!("each" in site)) {
        assert.ok(names.includes(name), name);
        declaredSites.add(name);
      } else {
        const use = ported.uses[site.use]!;
        const keys = use.copies?.map(({ key }) => key) ?? use.course?.keys;
        for (const key of keys ?? []) {
          assert.ok(names.includes(name + key), name + key);
          declaredSites.add(name + key);
        }
      }
    }
    const sitePorts: readonly string[] = names.filter((name) => declaredSites.has(name));
    for (const id of ["low", "high"]) {
      const { mass } = fixture.weigh(id);
      assert.ok(Math.abs(mass - expected.kg) <= 1e-9 + 1e-6 * expected.kg, `${id}: ${mass} kg`);
      const { min, max } = fixture.extent(id);
      assert.ok(
        Math.abs(min.y - (expected.foot ?? 0)) <= (expected.tolerance ?? 1e-6),
        `${id} stands at ${min.y}`,
      );
      const size = [max.x - min.x, max.y - min.y, max.z - min.z] as const;
      expected.size?.forEach((value, axis) => {
        if (value !== undefined)
          assert.ok(
            Math.abs(size[axis]! - value) <= (expected.tolerance ?? 1e-6),
            `${id} measures ${size.join(" x ")}`,
          );
      });
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product({ type: "reference", target: "part-model", id }, { type: "affordances" }),
      );
      for (const name of names) {
        const [x, y, z] = declaredSites.has(name)
          ? fixture.port(id, `site:${name}`).at
          : (() => {
              const found = affordances.find((site) => site.id === name);
              assert.ok(found, name);
              const { translation } = found.frame;
              return [translation.x, translation.y, translation.z] as const;
            })();
        assert.ok(
          x >= min.x - SITE_REACH &&
            x <= max.x + SITE_REACH &&
            y >= min.y - SITE_REACH &&
            y <= max.y + SITE_REACH &&
            z >= min.z - SITE_REACH &&
            z <= max.z + SITE_REACH,
          `${name} floats at ${x}, ${y}, ${z}`,
        );
      }
    }
    for (const { control, slides, least, most } of independentRanges(ported, fixture)) {
      const before = expected.after?.[control] ?? {};
      const move = (port: string, value: number, id: string): IPartFixture.IPort =>
        fixture.port(id, port, { ...before, [control]: value });
      const bare: boolean = expected.bare?.includes(control) ?? false;
      let shift: number = 0;
      for (const port of bare ? [`joint:${control}`] : sitePorts.map((name) => `site:${name}`)) {
        const from = move(port, least, "low");
        const to = move(port, most, "low");
        assertTriple(move(port, most, "high").at, to.at, `${port} at ${control} ${most}`);
        // A range of whole turns ends as it began, so a place on the way counts too.
        for (const { at, out, along } of [to, move(port, least + 0.3 * (most - least), "low")])
          shift = Math.max(
            shift,
            distance(from.at, at),
            distance(from.out, out),
            distance(from.along, along),
          );
      }
      // What a slide carries goes its whole stroke, which is short for a key.
      const carried: number = slides ? Math.min(1e-3, 0.5 * (most - least)) : 1e-3;
      assert.ok(shift > carried, `${control} carries ${bare ? "nothing" : "no site"}`);
    }
  } finally {
    fixture.close();
  }
}

/** The numeric ranges of the local joints that a public control moves by itself. */
function independentRanges(
  part: IAutoMoviePartAssembly,
  fixture: IPartFixture,
): readonly IRange[] {
  return Object.entries(part.controls ?? {}).flatMap(([control, target]): readonly IRange[] => {
    if (!("joint" in target)) return [];
    const join = part.joins[target.joint];
    assert.ok(join, control);
    if (join.type === "fixed" || join.drive === "follower") return [];
    const slides: boolean = join.type === "slide";
    if (join.type === "ball") {
      assert.ok(target.axis, control);
      const freedom = join[target.axis].range;
      if (freedom === null) return [{ control, slides, least: 0, most: 90 }];
      const { least, most } = freedom;
      if (typeof least === "number" && typeof most === "number")
        return [{ control, slides, least, most }];
    } else {
      if (join.range === "endless") return [{ control, slides, least: 0, most: 90 }];
      const [least, most] = join.range;
      if (!join.stops?.length && typeof least === "number" && typeof most === "number")
        return [{ control, slides, least, most }];
    }
    // Read both compiled limits whenever a draw or a contact determines travel.
    const range = (id: string) => {
      const joint = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "joints" },
      )).find((entry) => entry.id === target.joint);
      const axis = target.axis === undefined
        ? joint?.axes[0]
        : joint?.axes.find((entry) => entry.channel === target.axis);
      assert.ok(axis?.range, id + " " + control);
      return axis.range;
    };
    const actual = range("low");
    assert.deepEqual(range("high"), actual);
    return [{ control, slides, least: actual[0], most: actual[1] }];
  });
}

interface IRange {
  readonly control: string;
  readonly slides: boolean;
  readonly least: number;
  readonly most: number;
}

function distance(a: IPartFixture.Triple, b: IPartFixture.Triple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
