import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieModelPlace, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "./AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

function near(actual: number, expected: number, label: string, within: number = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= within, `${label}: ${actual} is not ${expected}`);
}

const MASS = 0.2;

function openPropContext(part: IAutoMoviePartAssembly) {
  const fixture = openPartFixture({ prop: part });
  try {
    const ref = { type: "reference", target: "part-model", id: "prop" } as const;
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "scene" }),
    );
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "affordances" }),
    );
    const joints = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "joints" }),
    );
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(ref, {
        tables: ["extent", "pose"],
        sites: affordances.map(({ id }) => id),
      }),
    );
    const partsOf = (name: string): string[] =>
      scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
    const site = (id: string): IAutoMovieModelPlace => {
      const found = affordances.find((one) => one.id === id);
      assert.ok(found, id);
      return found;
    };
    const direction = (id: string, axis: "x" | "y") =>
      AutoMovieGeometryQuaternion.rotateVector(
        site(id).frame.rotation,
        axis === "x"
          ? AutoMovieGeometryVector3.create(1, 0, 0)
          : AutoMovieGeometryVector3.create(0, 1, 0),
      );
    return { fixture, scene, affordances, joints, reader, partsOf, site, direction };
  } catch (error) {
    fixture.close();
    throw error;
  }
}

function withPart<T>(
  part: IAutoMoviePartAssembly,
  run: (ctx: Omit<ReturnType<typeof openPropContext>, "fixture">) => T,
): T {
  const { fixture, ...ctx } = openPropContext(part);
  try {
    return run(ctx);
  } finally {
    fixture.close();
  }
}

describe("stage prop blades", (): void => {
  for (const kind of ["foil", "epee", "sabre", "shinai", "longsword"] as const)
    test(`the ${kind} rises from its handle end to its length, and only a cutting form carries an edge`, (): void => {
      withPart(AutoMovieArchetypeStageBladeProp.part({ kg: MASS, kind, length: 1.1 }), (blade) => {
        const extent = archetypeExtent(blade.reader, "y");
        near(extent.low, 0, "handle end");
        near(extent.high, 1.1, "point");
        const cuts = kind !== "foil" && kind !== "epee";
        assert.equal(blade.affordances.some(({ id }) => id === "edge"), cuts);
        if (cuts) near(blade.direction("edge", "y").z, 1, "edge toward +Z");
      });
    });

  test("overrides a silhouette's guard and edge with a custom form", (): void => {
    withPart(
      AutoMovieArchetypeStageBladeProp.part({
        kind: "foil",
        kg: MASS,
        length: 1.1,
        form: { cuts: true, guard: "cross" },
      }),
      (custom) => {
        near(custom.direction("edge", "y").z, 1, "edge toward +Z");
      },
    );
  });
});

describe("stage prop shafts and ornaments", (): void => {
  test("a shaft stands to its height with a mid-shaft grip, each head wider than the last", (): void => {
    const widths = (["pike", "shuo", "mace"] as const).map((kind) =>
      withPart(AutoMovieArchetypeStageWeaponProp.part({ kg: MASS, kind, height: 1.5 }), (model) => {
        const vertical = archetypeExtent(model.reader, "y");
        near(vertical.low, 0, `${kind} foot`);
        near(vertical.high, 1.5, kind);
        const shaft = archetypeExtent(model.reader, "y", model.partsOf("shaft"));
        const grip = model.site("grip");
        assert.ok(grip.surface?.type === "line");
        const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
        assert.ok(
          grip.frame.translation.y - gripLen / 2 > shaft.low &&
            grip.frame.translation.y + gripLen / 2 < shaft.high,
          `${kind} grip in shaft`,
        );
        near(model.direction("grip", "x").y, 1, `${kind} grip +X`);
        near(model.direction("grip", "y").z, -1, `${kind} grip +Y`);
        return archetypeExtent(model.reader, "x", model.partsOf("ornament")).size;
      }),
    );
    assert.ok(widths[0]! < widths[1]! && widths[1]! < widths[2]!, `${widths}`);
  });

  test("a mace strikes with the front of its round ornament, below its point", (): void => {
    withPart(AutoMovieArchetypeStageWeaponProp.part({ kg: MASS, kind: "mace", height: 1.5 }), (mace) => {
      const ornParts = mace.partsOf("ornament");
      const across = archetypeExtent(mace.reader, "x", ornParts).size;
      near(across, archetypeExtent(mace.reader, "y", ornParts).size, "round");
      near(mace.site("tip").frame.translation.y, 1.5, "tip", 1e-12);
      const strike = mace.site("face").frame.translation;
      near(strike.z, archetypeExtent(mace.reader, "z", ornParts).high, "face", 1e-12);
      assert.ok(strike.y > mace.site("grip").frame.translation.y);
    });
  });

  test("a halberd carries its ornament to one side", (): void => {
    withPart(AutoMovieArchetypeStageWeaponProp.part({ kg: MASS, kind: "halberd", height: 1.5 }), (halberd) => {
      const side = archetypeExtent(halberd.reader, "x");
      assert.ok(side.high > 2 * -side.low, `${side.low} to ${side.high}`);
    });
  });

  test("a pole blade exposes its shaft marks and adds the side edge only on the side-blade profile", (): void => {
    for (const kind of ["longBlade", "sideBlade"] as const) {
      withPart(AutoMovieArchetypeStageWeaponProp.part({ kg: MASS, kind, height: 1.6 }), (model) => {
        near(archetypeExtent(model.reader, "y").high, 1.6, kind);
        for (const id of ["grip", "lowerGrip", "upperGrip", "shaftGrip", "tip", "edge", "rear"])
          model.site(id);
        assert.equal(
          model.affordances.some(({ id }) => id === "sideEdge"),
          kind === "sideBlade",
          kind,
        );
      });
    }
  });

  test("a linked prop swings its end about its hinge", (): void => {
    withPart(AutoMovieArchetypeStageWeaponProp.part({ kg: MASS, kind: "linked", height: 1.4 }), (linked) => {
      const linkJoint = linked.joints.find(({ id }) => id === "link")!;
      const link = linkJoint.rest.translation;
      const end = linked.site("end").frame.translation;
      const swung = requireArchetypeFixture(
        linked.reader.read({ type: "pose", state: { link: [90] } }),
      ).affordances.find(({ id }) => id === "end")!.frame.translation;
      const away = (point: typeof end): number =>
        Math.hypot(point.x - link.x, point.y - link.y, point.z - link.z);
      near(away(swung), away(end), "as far from the hinge");
      near(
        (swung.x - link.x) * (end.x - link.x) +
          (swung.y - link.y) * (end.y - link.y) +
          (swung.z - link.z) * (end.z - link.z),
        0,
        "a quarter turn away",
      );
    });
  });

  test("a fitted carrier holds a display down the channel with a belt hook facing its wearer", (): void => {
    withPart(AutoMovieArchetypeStageFittedCarrier.part({ kg: 0.25, display: 1.4 }), (carrier) => {
      const mouth = carrier.site("mouth").frame.translation;
      const seated = carrier.site("seated");
      const opening = carrier.site("opening");
      const length: number = archetypeExtent(carrier.reader, "y").high;
      near(mouth.y, length, "mouth at top");
      assert.ok(seated.frame.translation.y > mouth.y, "the display's cap stands above the mouth");
      assert.ok(opening.frame.translation.y > seated.frame.translation.y, "the whole display clears the mouth");
      for (const { id } of [seated, opening])
        near(carrier.direction(id, "y").y, -1, `${id} points down`);
      near(carrier.direction("belt", "y").x, -1, "belt hook faces -X");
      for (const [low, high, axis] of [
        ["left-wall", "right-wall", "x"],
        ["front-wall", "rear-wall", "z"],
      ] as const) {
        const [first, last] = [low, high]
          .map((id) => archetypeExtent(carrier.reader, axis, carrier.partsOf(id)))
          .sort((left, right) => left.low - right.low);
        assert.ok(last!.low - first!.high > 0, `clear between ${low} and ${high}`);
      }
    });
  });
});
