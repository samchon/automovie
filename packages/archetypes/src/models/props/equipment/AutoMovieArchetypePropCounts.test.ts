import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { AutoMovieArchetypeChessPiece as Piece } from "./AutoMovieArchetypeChessPiece";
import { AutoMovieArchetypeHandFan as Fan } from "./AutoMovieArchetypeHandFan";
import { AutoMovieArchetypeKeyRing as Ring } from "./AutoMovieArchetypeKeyRing";
import { AutoMovieArchetypeLaceUpShoe as Shoe } from "./AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLure as Lure } from "./AutoMovieArchetypeLure";
import { AutoMovieArchetypePaper as Paper } from "./AutoMovieArchetypePaper";
import { AutoMovieArchetypeSelfieStick as Stick } from "./AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeToothbrush as Brush } from "./AutoMovieArchetypeToothbrush";

const kg = 0.05;
const queen = Piece.HEADS.queen;
const rook = Piece.HEADS.rook;
assert.ok(queen.type === "turned" && queen.points);
assert.ok(rook.type === "tower");
const points = queen.points;
const merlons = rook.merlons;

const parts: readonly {
  input: string;
  least: number;
  make: (count: number) => IAutoMoviePartAssembly;
  group: RegExp;
  keep: RegExp;
  copies: number;
}[] = [
  {
    input: "ribs", least: 2, make: (ribs) => Fan.part({ ribs, kg }),
    group: /rib\d/, keep: /rivet/, copies: 3,
  },
  {
    input: "panels", least: 2, make: (panels) => Paper.part({ format: "foldedMap", panels, kg }),
    group: /panel\d/, keep: /map/, copies: 2,
  },
  {
    input: "points", least: 1, make: (count) => Lure.part({ build: { points: count }, kg }),
    group: /HookPoint-/, keep: /frontHook/, copies: 6,
  },
  {
    input: "rows", least: 1, make: (rows) => Brush.part({ build: { rows }, tufts: 2, kg }),
    group: /tuft\d/, keep: /handle/, copies: 6,
  },
  {
    input: "tufts", least: 1, make: (tufts) => Brush.part({ build: { rows: 2 }, tufts, kg }),
    group: /tuft\d/, keep: /handle/, copies: 6,
  },
  {
    input: "points", least: 0,
    make: (count) => Piece.part({ kind: "queen", head: { ...queen, points: { ...points, count } }, kg }),
    group: /point-/, keep: /head/, copies: 3,
  },
  {
    input: "merlons", least: 0,
    make: (count) => Piece.part({ kind: "rook", head: { ...rook, merlons: { ...merlons, count } }, kg }),
    group: /merlon-/, keep: /head/, copies: 3,
  },
];

for (const { input, least, make, group, keep, copies } of parts)
  test(`the assembled part keeps ${keep} when ${input} cannot be built`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const whole = buildPart(compiler, make(3));
      assert.deepEqual(whole.told, []);
      assert.equal(whole.parts.filter((name) => group.test(name)).length, copies);
      const retained = whole.parts.filter((name) => !group.test(name));
      assert.ok(retained.some((name) => keep.test(name)));
      for (const count of new Set([0, 2.5, 0x1_0000_0000, least - 1])) {
        const part = make(count);
        const result = buildPart(compiler, part);
        assert.deepEqual(result.told, count === 0 && least === 0 ? [] : [[input, count]]);
        assert.deepEqual(result.parts, retained);
        assert.ok(Math.abs(result.mass - kg) <= 1e-9);
        if (least === 2) {
          assert.deepEqual(result.sites, []);
          const joints = compiler.model.product(
            { type: "reference", target: "part-model", id: "thing" }, { type: "joints" },
          );
          assert.deepEqual(joints.value, []);
        } else assert.deepEqual(result.sites, whole.sites);
      }
    } finally {
      compiler.close();
    }
  });

function rejected<Site extends string, Dimension extends string>(
  input: string,
  make: (count: number) => IAutoMovieModelDeclaration<Site, Dimension>,
  surviving: readonly string[],
): void {
  test(`the standalone model reports the stated ${input} and keeps ${surviving.join(", ")}`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const count of [0, 2.5, 0x1_0000_0000]) {
        const declaration = make(count);
        const result = compiler.model.compile(declaration);
        assert.ok(!result.success && result.value);
        assert.deepEqual(result.errors.map(({ path, value }) => [path.split(".").at(-1), value]), [
          [input, count],
        ]);
        const publication = result.value;
        const { model } = publication;
        const cells = surviving.flatMap((id) => publishedParts({ compiler, publication }, id));
        assert.deepEqual(model.parts.map(({ id }) => id).sort(), cells.sort());
        if (input === "ribs" || input === "panels") {
          assert.deepEqual(model.affordances, []);
          assert.deepEqual(requireArchetypeFixture(compiler.model.product(publication, { type: "joints" })), []);
        }
      }
    } finally {
      compiler.close();
    }
  });
}

rejected("ribs", (ribs) => Fan.create({ ...Fan.REFERENCE.folding, kind: "folding", ribs }), ["rivet"]);
rejected("panels", (panels) => Paper.create({
  ...Paper.REFERENCE.foldedMap, format: "foldedMap", panels, width: 0.11, length: 0.25,
}), ["map"]);
rejected("points", (count) => Lure.create({ ...Lure.REFERENCE, build: { points: count } }),
  ["body", "lip", "frontHook", "rearHook"]);
rejected("rows", (rows) => Brush.create({ ...Brush.REFERENCE, build: { rows } }), ["handle", "head"]);
rejected("keyCount", (keyCount) => Ring.create({ ...Ring.REFERENCE, keyCount }), ["ring"]);

// The uncounted controls on these objects still work without any tubes or eyelets.
for (const fixture of [
  {
    input: "rows",
    create: (rows: number) => Shoe.create({ ...Shoe.REFERENCE, rows }),
    part: (rows: number) => Shoe.part({ rows, kg }),
    members: /-eyelet-|lace-rail/,
    accepted: 3,
    pieces: 14,
    rejected: [0, 2.5, 0x1_0000_0000],
    joints: ["toes"],
    sites: ["mouth", "wear"],
  },
  {
    input: "tubes",
    create: (tubes: number) => Stick.create({ ...Stick.REFERENCE, tubes }),
    part: (tubes: number) => Stick.part({ tubes, kg }),
    members: /section\d|shaft/,
    accepted: 7,
    pieces: 7,
    rejected: [0, 1, 2.5, 0x1_0000_0000],
    joints: ["clampOpening", "clampPitch", "extension", "shutterButton"],
    sites: ["grip", "phoneMount", "shutterButtonPush", "strapSeam", "wristStrap"],
  },
]) {
  test(`the independent sites and joints survive a rejected count of ${fixture.input}`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const { create, part, accepted, members, input } = fixture;
      const whole = buildPart(compiler, part(accepted));
      assert.deepEqual(whole.told, []);
      assert.equal(whole.parts.filter((id) => members.test(id)).length, fixture.pieces);
      const retained = whole.parts.filter((id) => !members.test(id)).sort();
      const { model } = requireArchetypeFixture(compiler.model.compile(create(accepted)));
      const cells = model.parts.map(({ id }) => id).filter((id) => !members.test(id)).sort();
      assert.ok(cells.length < model.parts.length);
      for (const count of fixture.rejected) {
        const rest = buildPart(compiler, part(count));
        assert.deepEqual(rest.told, [[input, count]]);
        assert.deepEqual([...rest.parts].sort(), retained);
        assert.ok(Math.abs(rest.mass - kg) <= 1e-9);
        assert.deepEqual(rest.sites, fixture.sites);
        const joints = compiler.model.product(
          { type: "reference", target: "part-model", id: "thing" }, { type: "joints" },
        );
        assert.deepEqual(joints.value?.map(({ id }) => id).sort(), fixture.joints);

        const result = compiler.model.compile(create(count));
        assert.ok(!result.success && result.value);
        assert.deepEqual(result.errors.map(({ path, value }) => [path.split(".").at(-1), value]), [
          [input, count],
        ]);
        const publication = result.value;
        assert.deepEqual(publication.model.parts.map(({ id }) => id).sort(), cells);
        assert.deepEqual(publication.model.affordances.map(({ id }) => id).sort(), fixture.sites);
        const controls = requireArchetypeFixture(compiler.model.product(publication, { type: "joints" }));
        assert.deepEqual(controls.map(({ id }) => id).sort(), fixture.joints);
      }
    } finally {
      compiler.close();
    }
  });
}
