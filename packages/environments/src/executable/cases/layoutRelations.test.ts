import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieEnvironmentFeature, AutoMovieEnvironmentRoom, AutoMovieEnvironmentSpace, AutoMovieEnvironmentSpine } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { requireFixture } from "./requireFixture";
import { compileEnvironment } from "./compileEnvironment";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentArea,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { requireDrawnFaults } from "./requireDrawnFaults";

describe("room relations", () => {
  test("binds each cup to its own repeated host", () => {
    using kept = new AutoMovieCompiler();
    const pair = (x: number, lifted: boolean, target: string, local: boolean) => [
      {
        type: "place" as const, id: "host", place: { offset: { x, y: 0.5, z: 0 } },
        content: AutoMovieEnvironmentFeature.prop({ model: { part: plainBox([1, 1, 1]) } }),
      },
      {
        type: "place" as const, id: "cup", place: { offset: { x, y: lifted ? 1.3 : 1.1, z: 0 } },
        content: AutoMovieEnvironmentFeature.prop({
          model: { part: plainBox([0.2, 0.2, 0.2]) },
          placement: {
            clearance: [], footprint: null,
            relations: [{
              kind: "on-support", ...(local && { local: true as const }),
              target: { kind: "prop-affordance", prop: target, affordance: "top" },
            }],
          },
        }),
      },
    ];
    const cell = (lifted: boolean, target: string) => AutoMovieEnvironmentSpace.compose({
      id: "counter", places: [],
      layout: { type: "environment", id: "room", entries: pair(0, lifted, target, true) },
    });
    const read = (owner: AutoMovieCompiler, lifted: boolean, target: string) => {
      const result = owner.environment.compile({
        id: "cafe", type: "environment", entries: pair(8, false, "cafe/host", false),
        space: AutoMovieEnvironmentSpine.compose({
          id: "line", spacing: 4, course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 8 }] },
          cells: {
            name: "bay", keys: ["one", "two"], space: cell(false, "host"),
            byKey: { two: { space: cell(lifted, target) } },
          },
        }),
      });
      assert.ok(result.value, JSON.stringify(!result.success && result.errors));
      const errors = result.success ? [] : result.errors;
      assert.deepEqual(errors.map(({ segments }) => segments.slice(-8)),
        lifted || target !== "host" ? [["layout", "entries", "cup", "content", "prop", "placement", "relations", 0]] : [],
        JSON.stringify(errors));
      if (lifted) {
        const gap = /Support gap is ([\d.e+-]+) m/.exec(errors[0]!.reason);
        assert.ok(gap && nclose(Number(gap[1]), 0.2, 1e-9));
      }
      if (target !== "host") assert.match(errors[0]!.reason, /affordance/);
      const placements = result.value.placements.map(({ path, frame }) => ({ path, frame }));
      assert.equal(placements.length, 6);
      const cup = placements.find(({ path }) => path[1] === "two" && path.at(-1) === "cup");
      assert.ok(cup && nclose(cup.frame.position.z, 4, 1e-9));
      assert.ok(nclose(cup.frame.position.y, lifted ? 1.3 : 1.1, 1e-9));
      return { unchanged: placements.filter((p) => p !== cup), cup, errors, warnings: result.warnings ?? [] };
    };
    const original = read(kept, false, "host");
    for (const [lifted, target] of [[true, "host"], [false, "cafe/host"], [false, "host"]] as const) {
      using fresh = new AutoMovieCompiler();
      const edit = read(kept, lifted, target);
      assert.deepEqual(edit, read(fresh, lifted, target));
      assert.deepEqual(edit.unchanged, original.unchanged);
      if (!lifted && target === "host") assert.deepEqual(edit, original);
    }
  });

  for (const lead of [true, false]) {
    test("keeps literal keys in overrides for " + (lead ? "a lead" : "a non-lead"), () => {
      using kept = new AutoMovieCompiler();
      const read = (owner: AutoMovieCompiler, keys: string[], key: string, turned: boolean) => {
        const name = "bank-" + key + (lead ? "" : "/cube");
        const result = owner.environment.compile({
          type: "environment", id: "flat",
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: turned ? 1 : 0, z: 0, w: turned ? 0 : 1 },
          },
          entries: [{ type: "place", id: "room", content: AutoMovieEnvironmentRoom.furnishedRoom({
            room: { type: "size", width: 8, depth: 8 },
            rows: [{
              id: "bank", keys, lead: lead ? "cube" : undefined, wall: "-z",
              pieces: [{
                id: "cube", model: plainBox([0.4, 0.4, 0.4]),
                relation: { type: "at", at: { x: 0, z: 0 } },
              }],
            }],
            overrides: { [name]: { type: "at", at: { x: 1, z: 1 } } },
          }) }],
        });
        assert.ok(result.value);
        const placements = result.value.placements.map(({ path, frame, iterations }) => ({ path, frame, iterations }));
        const errors = result.success ? [] : result.errors;
        assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]),
          keys.includes(key) ? [] : [["placement", ["entries", "room", "content", "overrides", name]]]);
        assert.deepEqual(result.warnings ?? [], []);
        assert.deepEqual(placements.map(({ path }) => path), keys.map((id) =>
          lead ? ["room", "bank-" + id] : ["room", "bank-" + id, "cube"]));
        const sign = turned ? -1 : 1;
        for (const [i, { frame: { position }, iterations }] of placements.entries()) {
          assert.deepEqual(iterations, [i]);
          assert.ok(nclose(position.z * sign, keys[i] === key ? 1 : -3.8, 1e-9), JSON.stringify({ name, position }));
          assert.ok(nclose(position.x * sign, keys[i] === key ? 1 : i === 0 ? -3.8 : -3.4, 1e-9),
            JSON.stringify({ name, position }));
        }
        return { placements, errors, warnings: result.warnings ?? [] };
      };
      const first = read(kept, ["A/B", "C"], "C", false);
      for (const [key, reversed, turned] of [
        ["missing/key", false, false], ["A/B", false, false], ["A/B", true, false],
        ["A/B", true, true], ["A/B", false, true], ["A/B", false, false], ["C", false, false],
      ] as const) {
        const keys = reversed ? ["C", "A/B"] : ["A/B", "C"];
        using fresh = new AutoMovieCompiler();
        const edited = read(kept, keys, key, turned);
        assert.deepEqual(edited, read(fresh, keys, key, turned));
        if (key === "C") assert.deepEqual(edited, first);
      }
    });
  }

  test("locates invalid elevation on the selected override", () => {
    using kept = new AutoMovieCompiler();
    const read = (owner: AutoMovieCompiler, base: number, edit?: number) => {
      const result = owner.environment.compile({
        type: "environment", id: "flat",
        entries: [{ type: "place", id: "room", content: AutoMovieEnvironmentRoom.furnishedRoom({
          room: { type: "size", width: 8, depth: 6 },
          pieces: [
            { id: "early", model: plainBox([0.4, 0.4, 0.4]), relation: {
              type: "at", at: { x: 0, z: 0 }, elevation: base,
            } },
            { id: "late", model: plainBox([0.4, 0.4, 0.4]), relation: { type: "at", at: { x: -2, z: 0 } } },
          ],
          overrides: edit === undefined ? undefined : {
            early: { type: "at", at: { x: 1, z: 1 }, elevation: edit },
          },
        }) }],
      });
      assert.ok(result.value);
      return {
        positions: result.value.placements.map(({ path, frame }) => [path, frame.position]),
        errors: result.success ? [] : result.errors, warnings: result.warnings ?? [],
      };
    };
    const initial = read(kept, 0);
    for (const [base, edit] of [[0, -1], [0, 0.5], [-1, 0.5], [-1, undefined], [0, undefined]] as const) {
      using fresh = new AutoMovieCompiler();
      const answer = read(kept, base, edit);
      assert.deepEqual(answer, read(fresh, base, edit));
      const at = edit === undefined ? 0 : 1;
      assert.deepEqual(answer.positions, [
        [["room", "early"], { x: at, y: (edit === 0.5 ? 0.7 : 0.2), z: at }],
        [["room", "late"], { x: -2, y: 0.2, z: 0 }],
      ]);
      assert.deepEqual(answer.warnings, []);
      const source = edit === undefined ? "pieces.early.relation" : "overrides.early";
      assert.deepEqual(answer.errors.map(({ path, reason }) => [path, reason]),
        (edit ?? base) < 0 ? [["$.entries.room.content." + source + ".elevation", "Negative elevation"]] : []);
      if (base === 0 && edit === undefined) assert.deepEqual(answer, initial);
    }
  });

  test("reports a tray spanning a counter notch", () => {
    using kept = new AutoMovieCompiler();
    const read = (owner: AutoMovieCompiler, x: number, z: number, heading: number, notch: boolean) => {
      const model = plainBox([4, 1, 4]);
      const result = owner.environment.compile({
        type: "environment", id: "flat",
        entries: [{ type: "place", id: "room", content: AutoMovieEnvironmentRoom.furnishedRoom({
          room: { type: "size", width: 8, depth: 8 },
          pieces: [
            {
              id: "counter", relation: { type: "at", at: { x: 0, z: 0 }, heading },
              model: !notch ? model : { ...model, sites: { top: {
                frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] },
                surface: { type: "patch", outline: [
                  { x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 },
                  { x: 0.25, z: 2 }, { x: 0.25, z: 0 }, { x: -0.25, z: 0 },
                  { x: -0.25, z: 2 }, { x: -2, z: 2 },
                ] },
              } } },
            },
            { id: "tray", model: plainBox([2, 0.1, 1]), relation: { type: "on", piece: "counter", site: "top", at: { x, z } } },
          ],
        }) }],
      });
      assert.ok(result.value);
      return {
        placed: result.value.placements.map(({ path, frame }) => ({ path, frame })),
        errors: result.success ? [] : result.errors, warnings: result.warnings ?? [],
      };
    };
    const original = read(kept, 0, -0.5, 0, true);
    for (const [x, z, turn, notch, bad] of [
      [0, 0, 0, true, true], [0, -0.5, 0, true, false], [0.5, 0, 90, true, true],
      [0.5, 0, 90, false, false], [0, -0.5, 0, true, false],
    ] as const) {
      using fresh = new AutoMovieCompiler();
      const answer = read(kept, x, z, turn, notch);
      assert.deepEqual(answer, read(fresh, x, z, turn, notch));
      assert.deepEqual(answer.placed.map(({ path }) => path[1]), ["counter", "tray"]);
      const center = answer.placed[1]!.frame.position;
      assert.ok(nclose(center.y, 1.05, 1e-9));
      assert.ok(nclose(center.x, turn ? z : x, 1e-9) && nclose(center.z, turn ? -x : z, 1e-9));
      assert.deepEqual(answer.warnings, []);
      assert.equal(answer.errors.length, bad ? 1 : 0, JSON.stringify(answer.errors));
      if (bad) {
        assert.ok(answer.errors[0]!.segments.includes("tray"));
        assert.match(answer.errors[0]!.reason, /Outside support top/);
      } else if (notch) assert.deepEqual(answer, original);
    }
  });

  test.each([false, true])("distinguishes wall rows from actual mounts with next = %s", (next) => {
    using kept = new AutoMovieCompiler();
    const read = (owner: AutoMovieCompiler, flush: boolean, turned: boolean) => {
      const block = plainBox([0.4, 0.4, 0.4]);
      const result = owner.environment.compile({
        type: "environment", id: "flat",
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: turned ? 1 : 0, z: 0, w: turned ? 0 : 1 } },
        entries: [{ type: "place", id: "room", content: AutoMovieEnvironmentRoom.furnishedRoom({
          room: { type: "size", width: 8, depth: 6 },
          rows: [{
            id: "row", keys: ["a"], wall: "-z", pieces: [
              { id: "first", model: block, relation: { type: "at", at: { x: 0, z: 0 } } },
              { id: "second", model: block, relation: { type: "at", at: { x: 1.5, z: flush ? 0 : 1 }, elevation: 1 } },
            ],
          }],
          pieces: next ? [
            { id: "base", model: block, relation: { type: "wall", wall: "+z", gap: 0.1 } },
            { id: "next", model: block, relation: { type: "next", piece: "base", gap: 0.1 } },
          ] : [],
        }) }],
      });
      const place = requireFixture(result);
      return {
        placed: place.placements.map(({ path, frame }) => ({ path, frame })),
        mounts: requireFixture(owner.environment.mounts(place)),
        report: requireFixture(owner.environment.supportReport(place)),
        warnings: result.warnings ?? [],
      };
    };
    const first = read(kept, true, false);
    for (const [flush, turned] of [[false, false], [false, true], [true, true], [true, false]] as const) {
      using fresh = new AutoMovieCompiler();
      const answer = read(kept, flush, turned);
      assert.deepEqual(answer, read(fresh, flush, turned));
      const pos = (id: string) => answer.placed.find(({ path }) => path.at(-1)?.endsWith(id))!.frame.position;
      const sign = turned ? -1 : 1;
      assert.ok(nclose(pos("first").z * sign, -2.8, 1e-9));
      assert.ok(nclose(pos("second").z * sign, flush ? -2.8 : -1.8, 1e-9));
      if (next) {
        assert.ok(nclose(pos("base").z * sign, 2.7, 1e-9));
        assert.ok(nclose(pos("next").z, pos("base").z, 1e-9));
        assert.ok(nclose(Math.abs(pos("next").x - pos("base").x), 0.5, 1e-9));
      }
      assert.deepEqual(answer.mounts.map(({ node }) => node), [
        "flat/room/row-a/first", ...(flush ? ["flat/room/row-a/second"] : []),
      ]);
      assert.equal(answer.report.find(({ node }) => node.endsWith("/second"))?.status, flush ? "wall-borne" : "floating");
      if (flush && !turned) assert.deepEqual(answer, first);
    }
  });

  test("a furnished room keeps its relations, clearances and faults", (): void => {
    const box = (
      id: string,
      width: number,
      depth: number,
      underside: number = 0,
    ): IAutoMovieModelDeclaration => ({
      type: "model",
      id,
      name: id,
      draw: { family: "box", units: {} },
      parts: [{ id: "body", shape: { type: "box", width, height: 1, depth } }],
      connections: [{
        parent: { part: null, offset: { y: underside } },
        child: { part: "body", align: { y: "min" } },
      }],
      physics: null,
    });
    const sofa = box("sofa", 2, 1);
    const table = box("table", 1, 0.6);
    // The left of who faces the sofa is its own right.
    const seat: IAutoMovieEnvironmentPiece = {
      id: "sofa",
      model: sofa,
      relation: { type: "wall", wall: "-z", along: { align: "start", offset: 1 } },
      clear: [{ name: "left", side: "right", depth: 0.5, width: 1 }],
    };
    const pieces: IAutoMovieEnvironmentPiece[] = [
      // A relation may name a piece that follows it.
      {
        id: "lamp",
        model: table,
        relation: { type: "next", piece: "sofa", gap: 0.1 },
      },
      seat,
      {
        id: "mirror",
        model: box("mirror", 0.5, 0.1, 1.2),
        relation: { type: "wall", wall: "+x", along: { align: "start", offset: 2 } },
      },
      {
        id: "coffee",
        model: table,
        relation: { type: "beside", piece: "sofa", side: "front", gap: 0.4, faces: "toward", along: { offset: 0.2 } },
        clear: [{ name: "front", side: "front", depth: 0.2 }],
      },
      { id: "stool", model: table, relation: { type: "at", at: { x: 2, z: 2 }, heading: 90 } },
    ];
    const compile = (
      params: Omit<IAutoMovieEnvironmentFurnishing, "type" | "room">,
    ) =>
      compileEnvironment({
        id: "house",
        entries: [
          {
            id: "room",
            type: "place", content: {
                type: "furnishing", room: { type: "size", width: 8, depth: 6 },
                ...params,
                pieces: params.pieces?.map((item) => ({
                  ...item, prop: item.prop ?? {},
                  model: "type" in item.model && item.model.type === "model"
                    ? { ...item.model, id: item.id } : item.model,
                })),
              },
          },
        ],
      });
    const placed = compile({ pieces });
    assert.ok(placed.success, JSON.stringify(placed));
    // The room reaches from -4 to 4 m along X and from -3 to 3 m along Z.
    for (const [role, x, y, z] of [
      ["sofa", -2, 0, -2.5],
      ["lamp", -0.4, 0, -2.7],
      ["mirror", 3.95, 0, -0.75],
      ["coffee", -1.8, 0, -1.3],
      ["stool", 2, 0, 2],
    ] as const) {
      const translation = environmentAnchor(placed.value, "room", role).position;
      assert.ok(
        nclose(translation.x, x, 1e-9) &&
          nclose(translation.y, y, 1e-9) &&
          nclose(translation.z, z, 1e-9),
        `${role} at ${JSON.stringify(translation)}`,
      );
    }
    assert.deepEqual(
      requireFixture(environmentCompiler.environment.supportReport(placed.value))
        .filter(({ status }) => status === "wall-borne")
        .map(({ node, support }) => [node, support]),
      [
        ["house/room/lamp", "house/room/walls/-z"],
        ["house/room/sofa", "house/room/walls/-z"],
        ["house/room/mirror", "house/room/walls/+x"],
      ],
    );

    // Its right is its local -X, so only there it is free.
    const near = (x: number) =>
      compile({
        pieces: [seat, { id: "plant", model: box("plant", 0.2, 0.2), relation: { type: "at", at: { x, z: -2.5 } } }],
      });
    assert.ok(near(-0.85).success);
    const entered = near(-3.2);
    const enteredFaults = requireDrawnFaults(entered);
    assert.match(enteredFaults[0]!.reason, /"plant" enters the free space "left" of "sofa"/);

    const early: IAutoMovieEnvironmentPiece = {
      id: "early",
      model: table,
      relation: { type: "beside", piece: "late", side: "front", gap: -1, minimumGap: 0, faces: "toward" },
    };
    const late = (offset: number): IAutoMovieEnvironmentPiece => ({
      id: "late",
      model: table,
      relation: { type: "wall", wall: "-z", along: { align: "start", offset } },
    });
    const faulty = compile({
      pieces: [
        early,
        late(0),
        { id: "other", model: table, relation: { type: "next", piece: "late", gap: -1, minimumGap: 0 } },
        { id: "none", model: table, relation: { type: "next", piece: "gone", elevation: -1 } },
      ],
    });
    const faults = requireDrawnFaults(faulty);
    assert.deepEqual(
      faults.map(({ path }) => path),
      ["early.relation.gap", "none.relation.elevation", "none.relation.piece", "other.relation.gap"].map(
        (path) => `$.entries.room.content.pieces.${path}`,
      ),
    );
    const beyond = compile({ pieces: [late(-1)] });
    assert.match(requireDrawnFaults(beyond)[0]!.reason, /"late" lies outside the room/);

    // An override stands in for the relation, whatever that says.
    const free = compile({
      pieces: [early],
      overrides: { early: { type: "at", at: { x: 1, z: 1 }, heading: 0 } },
    });
    assert.ok(free.success);
    assert.equal(environmentAnchor(free.value, "room", "early").position.x, 1);
  });

  const attempt = (content: IAutoMovieEnvironmentFurnishing) => compileEnvironment({
    id: "flat", entries: [{ id: "room", type: "place", content }],
  });

  test("a furnished room hangs a wall piece at its stated elevation and reports repeated or empty clearances by name", (): void => {
    const panel = plainBox([1, 0.6, 0.05]);
    const hung = attempt(
      AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 4, depth: 4 },
        pieces: [
          { id: "board", model: panel, relation: { type: "wall", wall: "+x", along: { align: "start" }, elevation: 1.2 } },
        ],
      }),
    );
    const board = requireFixture(hung).placements.find(({ id }) => id === "flat/room/board")?.bounds;
    assert.ok(board);
    assert.ok(nclose(board.min.y, 1.2, 1e-9), `${board.min.y}`);
    assert.ok(nclose(board.max.x, 2, 1e-9), "its back meets the +x wall");
    const faulty = attempt(
      AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 4, depth: 4 },
        pieces: [
          {
            id: "board",
            model: panel,
            relation: { type: "wall", wall: "-z", along: { align: "start" } },
            clear: [
              { name: "reach", side: "front", depth: 0.5 },
              { name: "reach", side: "front", depth: 0.5 },
              { name: "none", side: "front", depth: 0 },
            ],
          },
        ],
      }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.deepEqual(
      faults.map(({ path }) => path),
      [
        "$.entries.room.content.pieces.board.clear.none.depth",
        "$.entries.room.content.pieces.board.clear.reach",
      ],
    );
  });

  test("a crate stood in a kept-clear swing, beyond a wall or in a floor kept clear is drawn there and named", (): void => {
    const made = plainBox([0.6, 0.4, 0.5]);
    const crate = (layout: Partial<AutoMovieEnvironmentRoom.IProps>, at: { x: number; z: number }) => {
      const kit = AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 6, depth: 6 },
        ...layout,
        overrides: { crate: { type: "at", at, heading: 0 } },
        pieces: [{ id: "crate", model: made, relation: { type: "at", at: { x: 2, z: 2 } } }],
      });
      return compileEnvironment({
        id: "home",
        entries: [{ id: "room", type: "place", content: kit }],
      });
    };
    const swing: IAutoMovieEnvironmentArea[] = [{ id: "swing", outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 } }];
    // Clear of the swing, the crate stands.
    const clear = crate({ keepClear: swing }, { x: 2, z: 2 });
    assert.ok(clear.success, JSON.stringify(clear));
    const faulty = (
      result: ReturnType<typeof crate>,
      pattern: RegExp,
    ): void => {
      const faults = requireDrawnFaults(result);
      assert.equal(faults.length, 1);
      assert.match(faults[0]!.reason, pattern);
    };
    faulty(
      crate({ keepClear: swing }, { x: 0.1, z: 0.2 }),
      /"crate" enters the area "swing", which stays free, by [\d.]+ m/,
    );
    faulty(crate({}, { x: 5, z: 0 }), /"crate" lies outside the room/);
    faulty(
      crate(
        {
          room: { type: "size", width: 1.5, depth: 1.5 },
          keepClear: [{ id: "floor", outline: { type: "rectangle", x: -0.75, z: -0.75, width: 1.5, depth: 1.5 } }],
        },
        { x: 0, z: 0 },
      ),
      /"crate" enters the area "floor", which stays free, by [\d.]+ m/,
    );
    faulty(
      crate({ keepClear: [{ id: "bad", outline: { type: "rectangle", x: 2.5, z: 0, width: 1, depth: 1 } }] }, { x: 2, z: 2 }),
      /the area "bad" reaches out of the room/,
    );
  });

  test("a planned row takes either keys or a count and keeps independent pieces on a conflict", (): void => {
    type Row = NonNullable<AutoMovieEnvironmentRoom.IProps["rows"]>[number];
    const group = {
      id: "locker",
      wall: "-z",
      lead: "case",
      pieces: [
        { id: "case", model: plainBox([1, 1, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
      ],
    } as const;
    const furnish = (row: Row) =>
      attempt(AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 8, depth: 7 },
        pieces: [{ id: "spare", model: plainBox([1, 1, 1]), relation: { type: "wall", wall: "+z" } }],
        rows: [row],
      }));
    const roles = (result: ReturnType<typeof furnish>): string[] => {
      assert.ok(result.value);
      return result.value.placements.map(({ id }) => id).sort();
    };
    const keyed = furnish({ ...group, keys: ["a", "c"] });
    const counted = furnish({ ...group, count: 2 });
    assert.ok(keyed.success && counted.success);
    assert.deepEqual(roles(keyed), ["flat/room/locker-a", "flat/room/locker-c", "flat/room/spare"]);
    assert.deepEqual(roles(counted), ["flat/room/locker-1", "flat/room/locker-2", "flat/room/spare"]);
    for (const invalid of [
      // @ts-expect-error A row with explicit keys cannot also name a count.
      furnish({ ...group, keys: ["a"], count: 2 }),
      // @ts-expect-error A row must say how its groups are named.
      furnish(group),
    ]) {
      assert.deepEqual(requireDrawnFaults(invalid).map(({ path }) => path), [
        "$.entries.room.content.rows.locker.count",
      ]);
      assert.deepEqual(roles(invalid), ["flat/room/spare"]);
    }
  });

  test("a new kind of room is a list: its models, named measures, optional pieces and rows", () => {
    const room = { type: "size", width: 8, depth: 7 } as const;
    const plant = plainBox([0.4, 0.4, 0.4]);
    const waiting = (desk: ReturnType<typeof plainBox> | undefined, aisle: number, gap = aisle) => {
      const plan = AutoMovieEnvironmentRoom.plannedRoom({
        room, slots: {
          desk: { optional: true, model: desk, relation: { type: "wall", wall: "+z" } },
          "plant-1": { model: plant, relation: { type: "wall", wall: "-z", along: { align: "start" } } },
          "plant-2": { model: plant, relation: { type: "next", piece: "plant-1", gap } },
        },
      });
      const row = AutoMovieEnvironmentRoom.furnishedRoom({
        room, rows: [{
          id: "bench", count: 2, aisle, lead: "bench", pieces: [
            { id: "bench", model: plainBox([1.2, 0.45, 0.4]), relation: { type: "at", at: { x: 0, z: 0 } } },
            ...(desk ? [{ id: "bag", model: plant, relation: { type: "beside", piece: "bench", side: "left" } } as const] : []),
          ],
        }],
      });
      const value = requireFixture(attempt({ ...plan, rows: row.rows }));
      const bounds = (name: string) => {
        const box = value.placements.find(({ id }) => id === "flat/room/" + name)?.bounds;
        assert.ok(box);
        return box;
      };
      assert.ok(nclose(bounds("plant-2").min.x - bounds("plant-1").max.x, gap, 1e-9));
      if (desk) assert.ok(nclose(bounds("desk").max.x - bounds("desk").min.x, 1, 1e-9));
      return value.placements.map(({ id }) => id.replace("flat/room/", "")).sort();
    };
    assert.deepEqual(waiting(undefined, 1), ["bench-1", "bench-2", "plant-1", "plant-2"]);
    assert.deepEqual(waiting(plainBox([1, 1, 0.5]), 1, 0.3),
      ["bench-1", "bench-1/bag", "bench-2", "bench-2/bag", "desk", "plant-1", "plant-2"]);
  });
});
