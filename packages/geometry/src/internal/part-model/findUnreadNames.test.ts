import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
  IAutoMovieRigFreedom,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryUnreadNames } from "../../model/IAutoMovieGeometryUnreadNames";
import { deriveNumericSeed } from "../counter-random/deriveNumericSeed";

const SOURCE = { type: "estimate", reason: "unread-names unit control" } as const;

function boxLeaf(
  width: IAutoMovieModelDeclaration.IExpression<string> = 0.2,
  extra: Partial<Omit<IAutoMoviePartLeaf, "type" | "element" | "ports">> = {},
): IAutoMoviePartLeaf {
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width, height: 0.2, depth: 0.2 },
      weight: { type: "measured", kg: 1 },
      color: "#808080",
      roughness: 0.5,
    },
    ports: {
      base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      tip: { frame: { xyz: [0.2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
    ...extra,
  };
}

function band(minimum: number, maximum: number, unit: IAutoMovieModelBand["unit"] = "m"): IAutoMovieModelBand {
  return { minimum, maximum, unit, source: SOURCE };
}

/** A use of the registered model `id`. */
function reference(id: string, extra: Omit<IAutoMoviePartUse, "part"> = {}): IAutoMoviePartUse {
  return { ...extra, part: { type: "reference", target: "part-model", id } };
}

/** An assembly of a plain box and the given uses, in their order. */
function around(uses: Readonly<Record<string, IAutoMoviePartUse>>): IAutoMoviePartAssembly {
  return { type: "assembly", base: "body", uses: { body: { part: boxLeaf() }, ...uses }, joins: {} };
}

type UnreadItem = IAutoMovieGeometryUnreadNames.IItem;

/** A size that is told at a path, whose last segment is its name. */
function size(...segments: readonly [string, ...(string | number)[], string]): UnreadItem {
  return { kind: "size", name: segments.at(-1) as string, segments };
}

/** The unread names of a tree over registered models, each told by one warning at its place. */
function unreadOf(
  root: IAutoMoviePartUse, models: Readonly<Record<string, IAutoMoviePartUse>>,
): readonly UnreadItem[] {
  const result = AutoMovieGeometryModel.findUnreadNames({
    id: "house", root, resolve: (id) => models[id] ?? null,
  });
  assert.ok(result.success);
  const { items } = result.value;
  assert.deepEqual((result.warnings ?? []).map(({ segments }) => segments), items.map(({ segments }) => segments));
  return items;
}

describe("findUnreadNames", (): void => {
  test("counts a dimension read only by an active port projection", () => {
    const root: IAutoMoviePartUse = {
      draw: {
        family: "mount",
        units: { rise: "m" },
        bands: { rise: band(0.1, 0.2) },
        choices: { side: { value: "up", options: { up: {}, down: {} } } },
      },
      part: {
        ...boxLeaf(),
        ports: {
          face: {
            accepts: "both",
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            when: { axis: "side", option: "up" },
            project: { type: "exit", toward: [1, { dimension: "rise" }, 0] },
          },
        },
      },
    };
    for (const side of ["up", "down", "up"]) {
      const result = AutoMovieGeometryModel.findUnreadNames({
        id: "mount", root, choices: { side },
      });
      assert.ok(result.success);
      assert.deepEqual(result.value.items, side === "up" ? [] : [{
        name: "rise", kind: "size", segments: ["root", "draw", "bands", "rise"],
      }]);
    }
  });

  test("reads the symmetry condition before its map in an active variant", () => {
    const root: IAutoMoviePartUse = {
      draw: {
        family: "guard", units: { show: "", width: "m" },
          choices: { side: { value: "up", options: { up: {}, down: {} } } },
        bands: { width: band(0.1, 0.2) },
        limits: { show: { minimum: 0, maximum: 1, unit: "", source: SOURCE, required: true, whole: true } },
      },
      part: {
        type: "assembly", base: "box", uses: { box: { part: boxLeaf(0.2, {}) } }, joins: {},
        variants: [{ when: { axis: "side", option: "up" }, rig: { symmetries: [{
          id: "pair", enabled: { dimension: "show" }, parts: [], values: [],
          map: { type: "mirror", point: { x: { dimension: "width" }, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
        }] } }],
      },
    };
    for (const show of [0, 1, 0]) {
      const result = AutoMovieGeometryModel.findUnreadNames({
        id: "guard", root, values: { show }, choices: { side: "up" },
      });
      assert.ok(result.success);
      assert.deepEqual(result.value.items, show ? [] : [
        { kind: "size", name: "width", segments: ["root", "draw", "bands", "width"] },
      ]);
    }
  });

  test("a size that only the rising places of a leaf read is read, alone and through a model", () => {
    const draw: IAutoMovieModelDraw = {
      family: "vase", units: { floor: "m", spare: "m" },
      bands: { floor: band(0.01, 0.02), spare: band(0.01, 0.02) },
    };
    const vase = (rising?: IAutoMoviePartLeaf["rising"]): IAutoMoviePartUse =>
      ({ draw, part: boxLeaf(0.2, rising && { rising }) });
    const places = [
      { path: ["stations", 0, "y"], value: 0 }, { path: ["floor"], value: { dimension: "floor" } },
    ] as const;
    // The last segment of a path is text and reads no size of that name.
    for (const [use, unread] of [
      [vase(places), ["spare"]],
      [vase([places[0], { path: ["spare"], value: 0.1 }]), ["floor", "spare"]],
      [vase(), ["floor", "spare"]],
    ] as const) {
      const expected = unread.map((name) => size("root", "draw", "bands", name));
      assert.deepEqual(unreadOf(use, {}), expected);
      assert.deepEqual(unreadOf({ ...use, part: reference("inner").part }, { inner: { part: use.part } }), expected);
    }
  });

  test("a symmetry value reads its guard even when its offset is unused", () => {
    const root: IAutoMoviePartUse = {
      draw: {
        family: "guard", units: { show: "", gap: "m" }, bands: { gap: band(0.1, 0.2) },
        limits: { show: { minimum: 0, maximum: 1, unit: "", source: SOURCE, required: true, whole: true } },
      },
      part: {
        type: "assembly", base: "box", uses: { box: { part: boxLeaf() } }, joins: {},
        rig: { symmetries: [{
          id: "mirror", parts: [],
          map: { type: "mirror", normal: { x: 1, y: 0, z: 0 }, point: { x: 0, y: 0, z: 0 } },
          values: [{
            coordinate: { of: "slide" }, enabled: { dimension: "show" }, factor: -1, offset: { dimension: "gap" },
          }],
        }] },
      },
    };
    for (const show of [0, 1, 0]) {
      const result = AutoMovieGeometryModel.findUnreadNames({ id: "guard", root, values: { show } });
      assert.ok(result.success);
      assert.deepEqual(result.value.items, show ? [] : [
        { kind: "size", name: "gap", segments: ["root", "draw", "bands", "gap"] },
      ]);
    }
  });

  test("an omitted finish body reads its condition but none of its nested dimensions", () => {
    const root: IAutoMoviePartUse = {
      draw: {
        family: "finish", units: { count: "", width: "m" },
        bands: { width: band(0.1, 0.2) },
        limits: {
          count: { minimum: 0, maximum: 3, unit: "", source: SOURCE, required: true, whole: true },
        },
      },
      part: boxLeaf(0.2, {
        drawing: { type: "finish", bodies: [
          { form: { type: "block", edge: 0.01 } },
          {
            enabled: { operator: ">", left: { dimension: "count" }, right: 0 },
            form: { type: "finish", bodies: [{ form: { type: "block", edge: { dimension: "width" } } }] },
          },
        ] },
      }),
    };
    for (const count of [0, 1, 0]) {
      const result = AutoMovieGeometryModel.findUnreadNames({ id: "finish", root, values: { count } });
      assert.ok(result.success);
      assert.deepEqual(result.value.items, count ? [] : [
        { kind: "size", name: "width", segments: ["root", "draw", "bands", "width"] },
      ]);
    }
  });

  test("reads guard inputs and only the selected child's dimensions through edit and undo", () => {
    const root: IAutoMoviePartUse = {
      draw: {
        family: "panels",
        units: { count: "", width: "m" },
        bands: { width: band(0.1, 0.2) },
        limits: {
          count: {
            minimum: 0, maximum: 3, unit: "", source: SOURCE, required: true, whole: true,
          },
        },
      },
      part: {
        type: "assembly",
        base: "base",
        uses: { base: { part: boxLeaf() } },
        joins: {},
        variants: [{
          when: [],
          uses: {
            panel: {
              enabled: { operator: ">", left: { dimension: "count" }, right: 0 },
              part: boxLeaf({ dimension: "width" }),
            },
          },
        }],
      },
    };
    for (const count of [0, 1, 1.5, 2, 0]) {
      const result = AutoMovieGeometryModel.findUnreadNames({
        id: "panels", root, values: { count },
      });
      assert.ok(result.success);
      assert.deepEqual(result.value.items, count === 1 || count === 2 ? [] : [
        { kind: "size", name: "width", segments: ["root", "draw", "bands", "width"] },
      ]);
    }
  });

  test("keeps numeric selection local to each copy of the same reference", () => {
    const target: IAutoMoviePartUse = {
      draw: { family: "row", units: { count: "", width: "m" } },
      part: {
        type: "assembly",
        base: "base",
        uses: {
          base: { part: boxLeaf() },
          panel: { enabled: { dimension: "count" }, part: boxLeaf({ dimension: "width" }) },
        },
        joins: {},
      },
    };
    const result = AutoMovieGeometryModel.findUnreadNames({
      id: "rows",
      root: {
        draw: { family: "rows", units: { width: "m" }, fixed: { width: 0.2 } },
        part: {
          type: "assembly",
          base: "base",
          uses: {
            base: { part: boxLeaf() },
            row: {
              part: { type: "reference", target: "part-model", id: "row" },
              bindings: { width: { dimension: "width" } },
              copies: [
                { key: "closed", values: { count: 0 } },
                { key: "open", values: { count: 1 } },
                { key: "override", values: { count: 0, spare: 0.3 } },
              ],
            },
          },
          joins: {},
        },
      },
      resolve: (id) => id === "row" ? target : null,
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.items, [
      { kind: "size", name: "spare", segments: ["root", "part", "uses", "row", "copies", 2, "values", "spare"] },
    ]);
  });

  test("names a control without a reader", (): void => {
    const gatePart = (withReleaseLaw: boolean): IAutoMoviePartAssembly => ({
      type: "assembly",
      base: "post",
      uses: {
        post: { part: boxLeaf() },
        wing: { part: boxLeaf() },
      },
      joins: {
        leftWing: {
          type: "hinge",
          from: { use: "post", name: "tip" },
          to: { use: "wing", name: "base" },
          range: [-90, 90],
        },
      },
      controls: {
        leftWing: { joint: "leftWing" },
        release: { channel: "release" },
      },
      rig: {
        channels: [
          { id: "release", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
        ],
        ...(withReleaseLaw
          ? {
              couplings: [
                {
                  type: "sum",
                  id: "leftWingCatch",
                  terms: [{ coordinate: { of: "leftWing" }, factor: 1 }],
                  range: { least: 0, most: 0 },
                  while: [
                    { coordinate: { of: "leftWing" }, range: { least: 0, most: 0 } },
                    { coordinate: { of: "release" }, range: { least: 0, most: 0 } },
                  ],
                },
              ],
            }
          : {}),
      },
    });

    const unread = AutoMovieGeometryModel.findUnreadNames({
      id: "gate-unread",
      root: { part: gatePart(false) },
    });
    assert.ok(unread.success);
    assert.deepEqual(unread.value.items, [
      {
        kind: "control",
        name: "release",
        segments: ["root", "part", "controls", "release"],
      },
    ]);
    assert.equal(unread.warnings?.length, 1);
    assert.equal(unread.warnings![0]!.severity, "warning");
    assert.equal(unread.warnings![0]!.kind, "reference");
    assert.equal(unread.warnings![0]!.value, "release");
    assert.deepEqual(unread.warnings![0]!.segments, ["root", "part", "controls", "release"]);

    // Repaired twin: release control read only by a coupling law gives zero findings.
    const repaired = AutoMovieGeometryModel.findUnreadNames({
      id: "gate-repaired",
      root: { part: gatePart(true) },
    });
    assert.ok(repaired.success);
    assert.deepEqual(repaired.value.items, []);
    assert.equal(repaired.warnings, undefined);
  });

  test("preserves live course travel controls and reports unread forwarded aliases once at declaration", (): void => {
    const bandAssembly = (withTravel: boolean): IAutoMoviePartAssembly => {
      const inner: IAutoMoviePartAssembly = {
        type: "assembly",
        base: "comb",
        uses: {
          comb: {
            part: {
              type: "frame",
              ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
            },
          },
          treads: {
            part: boxLeaf(),
            course: {
              shape: { type: "line", along: "z", align: "min", length: 2 },
              spacing: { most: 0.4 },
              ...(withTravel ? { travels: { by: "run", step: "distance" } } : {}),
            },
          },
        },
        joins: {},
        ports: { base: { use: "comb", name: "base" } },
        controls: { run: { channel: "run" } },
        rig: { channels: [{ id: "run", unit: "m", range: null, rest: 0 }] },
      };
      return {
        type: "assembly",
        base: "truss",
        uses: {
          truss: { part: boxLeaf() },
          carrier: { part: inner },
        },
        joins: {
          mount: {
            type: "fixed",
            from: { use: "truss", name: "tip" },
            to: { use: "carrier", name: "base" },
          },
        },
        controls: { run: { use: "carrier", name: "run" } },
      };
    };

    const live = AutoMovieGeometryModel.findUnreadNames({
      id: "walkway-live",
      root: { part: bandAssembly(true) },
    });
    assert.ok(live.success);
    assert.deepEqual(live.value.items, []);
    assert.equal(live.warnings, undefined);

    const broken = AutoMovieGeometryModel.findUnreadNames({
      id: "walkway-broken",
      root: { part: bandAssembly(false) },
    });
    assert.ok(broken.success);
    // Reported once at the inner control declaration, not duplicated at the outer forwarding alias.
    assert.deepEqual(broken.value.items, [
      {
        kind: "control",
        name: "run",
        segments: ["root", "part", "uses", "carrier", "part", "controls", "run"],
      },
    ]);
    assert.equal(broken.warnings?.length, 1);
  });

  test("treats limits, checks and outcomes as size consumers and excludes unit-only dictionary keys", (): void => {
    const build = (keepConsumers: boolean): IAutoMoviePartUse => {
      const draw: IAutoMovieModelDraw = {
        family: "fixture",
        units: {
          width: "m",
          stalls: "",
          span: "m",
          clearance: "m",
          breakEnergy: "J",
          maxBox: "m",
          absentSag: "m",
        },
        fixed: {
          width: 0.4,
          stalls: 4,
          span: 1.0,
          clearance: 0.2,
          breakEnergy: 25,
          maxBox: 0.8,
        },
        ...(keepConsumers
          ? {
              limits: {
                stalls: {
                  minimum: 1,
                  maximum: 16,
                  whole: true,
                  unit: "",
                  source: SOURCE,
                },
              },
              constraints: [
                {
                  terms: { span: 1, clearance: -1 },
                  minimum: 0.1,
                  reason: "Span exceeds clearance.",
                },
              ],
            }
          : {}),
      };
      return {
        draw,
        ...(keepConsumers
          ? { slot: { demand: { maxSize: { x: { dimension: "maxBox" } } } } }
          : {}),
        part: boxLeaf(
          { dimension: "width" },
          keepConsumers
            ? { flight: { outcome: { fracture: { dimension: "breakEnergy" } } } }
            : {},
        ),
      };
    };

    const live = AutoMovieGeometryModel.findUnreadNames({
      id: "consumers-live",
      root: build(true),
    });
    assert.ok(live.success);
    assert.deepEqual(live.value.items, []);
    assert.equal(live.warnings, undefined);

    const stripped = AutoMovieGeometryModel.findUnreadNames({
      id: "consumers-stripped",
      root: build(false),
    });
    assert.ok(stripped.success);
    // `absentSag` is present only in `draw.units` and must not be reported.
    assert.deepEqual(
      stripped.value.items.map(({ kind, name }) => [kind, name]),
      [
        ["size", "stalls"],
        ["size", "span"],
        ["size", "clearance"],
        ["size", "breakEnergy"],
        ["size", "maxBox"],
      ],
    );
    assert.equal(stripped.warnings?.length, 5);
  });

  test("exempts passive joints and follower joints without law, while checking unreached independent joints, loops and shares", (): void => {
    const assembly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "frame",
      uses: {
        frame: { part: boxLeaf() },
        freeDoor: { part: boxLeaf() },
        caster: { part: boxLeaf() },
        orphanFollower: { part: boxLeaf() },
        linkA: { part: boxLeaf() },
        linkB: { part: boxLeaf() },
        sharedLeft: { part: boxLeaf() },
        sharedRight: { part: boxLeaf() },
        chainUnreached: {
          part: boxLeaf(),
          course: {
            count: 3,
            chain: {
              from: "tip",
              to: "base",
              joint: { type: "hinge", range: [-45, 45] },
            },
          },
        },
        chainPassive: {
          part: boxLeaf(),
          course: {
            count: 3,
            chain: {
              from: "tip",
              to: "base",
              joint: { type: "hinge", range: [-45, 45], drive: "passive" },
            },
          },
        },
        chainControlled: {
          part: boxLeaf(),
          course: {
            count: 3,
            chain: {
              from: "tip",
              to: "base",
              joint: { type: "hinge", range: [-45, 45] },
              control: "fold",
            },
          },
        },
      },
      joins: {
        freeDoor: {
          type: "hinge",
          from: { use: "frame", name: "tip" },
          to: { use: "freeDoor", name: "base" },
          range: [-90, 90],
        },
        caster: {
          type: "hinge",
          from: { use: "frame", name: "tip" },
          to: { use: "caster", name: "base" },
          range: "endless",
          drive: "passive",
        },
        orphanFollower: {
          type: "hinge",
          from: { use: "frame", name: "tip" },
          to: { use: "orphanFollower", name: "base" },
          range: [-45, 45],
          drive: "follower",
        },
        armA: {
          type: "hinge",
          from: { use: "frame", name: "tip" },
          to: { use: "linkA", name: "base" },
          range: [-60, 60],
        },
        armB: {
          type: "hinge",
          from: { use: "linkA", name: "tip" },
          to: { use: "linkB", name: "base" },
          range: [-60, 60],
        },
        sharedLeft: {
          type: "hinge",
          from: { use: "frame", name: "tip" },
          to: { use: "sharedLeft", name: "base" },
          range: [-30, 30],
        },
        sharedRight: {
          type: "hinge",
          from: { use: "frame", name: "tip" },
          to: { use: "sharedRight", name: "base" },
          range: [-30, 30],
        },
      },
      controls: {
        driveBoth: { channel: "driveBoth" },
      },
      rig: {
        channels: [
          { id: "driveBoth", unit: "deg", range: { least: -30, most: 30 }, rest: 0 },
        ],
        shares: [
          {
            id: "pairShare",
            parts: [
              { coordinate: { of: "sharedLeft" }, share: 0.5 },
              { coordinate: { of: "sharedRight" }, share: 0.5 },
            ],
          },
        ],
        couplings: [
          {
            type: "loop",
            id: "closedFourBar",
            a: "frame",
            b: "armB",
            hold: {},
          },
          {
            type: "table",
            id: "drivePair",
            leader: { of: "driveBoth" },
            follower: { of: "pairShare" },
            rows: [
              { leader: -30, follower: -30 },
              { leader: 30, follower: 30 },
            ],
          },
        ],
      },
    };

    const result = AutoMovieGeometryModel.findUnreadNames({
      id: "joints-check",
      root: { part: assembly },
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.items, [
      {
        kind: "joint",
        name: "chainUnreached.chain",
        segments: ["root", "part", "uses", "chainUnreached", "course", "chain", "joint"],
      },
      {
        kind: "joint",
        name: "freeDoor",
        segments: ["root", "part", "joins", "freeDoor"],
      },
    ]);
  });

  test("traces leaf forms, outputs, latches, rangeBy and catches dead coupling, law and shadowed chains", (): void => {
    const formLeaf: IAutoMoviePartLeaf = boxLeaf(0.2, {
      form: {
        control: "contraction",
        rows: [
          { at: 0 },
          { at: 1, shape: { type: "box", width: 0.15, height: 0.2, depth: 0.2 } },
        ],
      },
    });

    const build = (connectDeadChain: boolean): IAutoMoviePartUse => ({
      draw: {
        family: "chains",
        units: {
          deadBase: "m",
          deadDerived: "m",
          liveBase: "m",
          liveDerived: "m",
          shadowedOuter: "m",
        },
        fixed: {
          deadBase: 0.1,
          liveBase: 0.2,
          shadowedOuter: 0.3,
        },
        laws: {
          deadDerived: { operator: "*", left: { dimension: "deadBase" }, right: 2 },
          liveDerived: { operator: "*", left: { dimension: "liveBase" }, right: 2 },
        },
      },
      part: {
        type: "assembly",
        base: "mantle",
        uses: {
          mantle: { part: formLeaf },
          lid: { part: boxLeaf({ dimension: "liveDerived" }) },
          shadowedChild: {
            draw: {
              family: "inner",
              units: { shadowedOuter: "m" },
              fixed: { shadowedOuter: 0.5 },
            },
            part: boxLeaf({ dimension: "shadowedOuter" }),
          },
        },
        joins: {
          lid: {
            type: "hinge",
            from: { use: "mantle", name: "tip" },
            to: { use: "lid", name: "base" },
            range: [0, 90],
          },
          mountShadow: {
            type: "fixed",
            from: { use: "mantle", name: "base" },
            to: { use: "shadowedChild", name: "base" },
          },
        },
        controls: {
          contraction: { use: "mantle", name: "contraction" },
          lid: { joint: "lid" },
          latchKey: { channel: "latchKey" },
          rangeLimiter: { channel: "rangeLimiter" },
          chA: { channel: "chA" },
          chB: { channel: "chB" },
        },
        rig: {
          channels: [
            { id: "latchKey", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
            { id: "rangeLimiter", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
            { id: "chA", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
            { id: "chB", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
          ],
          coordinates: [
            {
              coordinate: { of: "lid" },
              rangeBy: {
                coordinate: { of: "rangeLimiter" },
                rows: [
                  { at: 0, least: 0, most: 45 },
                  { at: 1, least: 0, most: 90 },
                ],
              },
            },
          ],
          couplings: [
            {
              type: "latch",
              id: "lidLatch",
              locked: { of: "lid" },
              by: { of: "latchKey" },
              free: { least: 0.5, most: 1 },
            },
            {
              type: "table",
              id: "deadChain",
              leader: { of: "chA" },
              follower: { of: "chB" },
              rows: [
                { leader: 0, follower: 0 },
                { leader: 1, follower: 1 },
              ],
            },
          ],
        },
        ...(connectDeadChain
          ? {
              outputs: [
                {
                  channel: "chB",
                  factor: 1,
                  to: { type: "look", part: "lid", property: "opacity" },
                },
              ],
            }
          : {}),
      },
    });

    const disconnected = AutoMovieGeometryModel.findUnreadNames({
      id: "chains-dead",
      root: build(false),
    });
    assert.ok(disconnected.success);
    assert.deepEqual(
      disconnected.value.items.map(({ kind, name }) => [kind, name]),
      [
        ["size", "deadBase"],
        ["size", "deadDerived"],
        ["size", "shadowedOuter"],
        ["control", "chA"],
        ["control", "chB"],
      ],
    );

    const connected = AutoMovieGeometryModel.findUnreadNames({
      id: "chains-live",
      root: build(true),
    });
    assert.ok(connected.success);
    assert.deepEqual(
      connected.value.items.map(({ kind, name }) => [kind, name]),
      [
        ["size", "deadBase"],
        ["size", "deadDerived"],
        ["size", "shadowedOuter"],
      ],
    );
  });

  test("ignores absent choice variants and reports active variant declarations at their variant paths", (): void => {
    const root: IAutoMoviePartUse = {
      draw: {
        family: "cabinet",
        units: { width: "m", trim: "m" },
        bands: { width: band(0.4, 0.8) },
        choices: {
          style: {
            value: "plain",
            options: {
              plain: {},
              deluxe: { bands: { trim: band(0.01, 0.03) } },
            },
          },
        },
      },
      part: {
        type: "assembly",
        base: "body",
        uses: {
          body: { part: boxLeaf({ dimension: "width" }) },
          door: { part: boxLeaf() },
        },
        joins: {},
        controls: {
          door: { joint: "door" },
        },
        variants: [
          {
            when: { axis: "style", option: "plain" },
            joins: {
              door: {
                type: "fixed",
                from: { use: "body", name: "tip" },
                to: { use: "door", name: "base" },
              },
            },
          },
          {
            when: { axis: "style", option: "deluxe" },
            joins: {
              door: {
                type: "hinge",
                from: { use: "body", name: "tip" },
                to: { use: "door", name: "base" },
                range: [0, 90],
              },
              unreachedLatch: {
                type: "slide",
                from: { use: "body", name: "base" },
                to: { use: "door", name: "tip" },
                range: [0, 0.05],
              },
            },
            controls: {
              fancyLight: { channel: "fancyLight" },
            },
            rig: {
              channels: [
                { id: "fancyLight", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
              ],
            },
          },
        ],
      },
    };

    const plain = AutoMovieGeometryModel.findUnreadNames({
      id: "cabinet-plain",
      root,
    });
    assert.ok(plain.success);
    assert.deepEqual(plain.value.items, []);

    const deluxe = AutoMovieGeometryModel.findUnreadNames({
      id: "cabinet-deluxe",
      root,
      choices: { style: "deluxe" },
    });
    assert.ok(deluxe.success);
    assert.deepEqual(deluxe.value.items, [
      {
        kind: "size",
        name: "trim",
        segments: ["root", "draw", "choices", "style", "options", "deluxe", "bands", "trim"],
      },
      {
        kind: "joint",
        name: "unreachedLatch",
        segments: ["root", "part", "variants", 1, "joins", "unreachedLatch"],
      },
      {
        kind: "control",
        name: "fancyLight",
        segments: ["root", "part", "variants", 1, "controls", "fancyLight"],
      },
    ]);
  });

  test("resolves registered part-model references, propagates bindings, handles cycles and preserves partial results", (): void => {
    const legModel: IAutoMoviePartUse = {
      draw: {
        family: "leg",
        units: { len: "m" },
      },
      part: boxLeaf({ dimension: "len" }),
    };

    const tableRoot: IAutoMoviePartUse = {
      draw: {
        family: "table",
        units: { legLen: "m", deadTop: "m" },
        fixed: { legLen: 0.7, deadTop: 0.05 },
      },
      part: {
        type: "assembly",
        base: "top",
        uses: {
          top: { part: boxLeaf() },
          leftLeg: {
            part: { type: "reference", target: "part-model", id: "leg" },
            bindings: { len: { dimension: "legLen" } },
          },
          rightLeg: {
            part: { type: "reference", target: "part-model", id: "leg" },
            bindings: { len: { dimension: "legLen" } },
            values: { spare: 0.2 },
          },
          missingRef: {
            part: { type: "reference", target: "part-model", id: "absent-model" },
            values: { unknownInput: 1 },
          },
        },
        joins: {},
      },
    };

    const resolved = AutoMovieGeometryModel.findUnreadNames({
      id: "table",
      root: tableRoot,
      resolve: (id) => (id === "leg" ? legModel : null),
    });
    assert.ok(resolved.success);
    // `legLen` is consumed across the reference binding; `unknownInput` on missing ref is preserved;
    // `deadTop` and `rightLeg.values.spare` are reported once each.
    assert.deepEqual(resolved.value.items, [
      { kind: "size", name: "deadTop", segments: ["root", "draw", "fixed", "deadTop"] },
      { kind: "size", name: "spare", segments: ["root", "part", "uses", "rightLeg", "values", "spare"] },
    ]);

    // Cyclic references terminate cleanly without throwing and preserve partial findings.
    const cyclicA: IAutoMoviePartUse = {
      draw: { family: "cyc", units: { orphan: "m" }, fixed: { orphan: 1 } },
      part: {
        type: "assembly",
        base: "b",
        uses: {
          b: { part: { type: "reference", target: "part-model", id: "cycB" } },
        },
        joins: {},
      },
    };
    const cyclicB: IAutoMoviePartUse = {
      part: {
        type: "assembly",
        base: "a",
        uses: {
          a: { part: { type: "reference", target: "part-model", id: "cycA" } },
        },
        joins: {},
      },
    };
    const cyclic = AutoMovieGeometryModel.findUnreadNames({
      id: "cycA",
      root: cyclicA,
      resolve: (id) => (id === "cycA" ? cyclicA : id === "cycB" ? cyclicB : null),
    });
    assert.ok(cyclic.success);
    assert.deepEqual(cyclic.value.items, [
      { kind: "size", name: "orphan", segments: ["root", "draw", "fixed", "orphan"] },
    ]);

    // Direct self-cycle, sibling cyclic references, and unresolved sibling references
    // also terminate without duplicating root declarations or dropping partial findings.
    const selfAndSiblings: IAutoMoviePartUse = {
      draw: { family: "selfCyc", units: { orphanSelf: "m" }, fixed: { orphanSelf: 1 } },
      part: {
        type: "assembly",
        base: "direct",
        uses: {
          direct: { part: { type: "reference", target: "part-model", id: "selfCyc" } },
          sib1: { part: { type: "reference", target: "part-model", id: "cycB" } },
          sib2: { part: { type: "reference", target: "part-model", id: "cycB" } },
          unresolved: {
            part: { type: "reference", target: "part-model", id: "missing-ref" },
            values: { keptOnMissing: 2 },
          },
        },
        joins: {},
      },
    };
    const directRes = AutoMovieGeometryModel.findUnreadNames({
      id: "selfCyc",
      root: selfAndSiblings,
      resolve: (id) =>
        id === "selfCyc" ? selfAndSiblings : id === "cycB" ? cyclicB : id === "cycA" ? cyclicA : null,
    });
    assert.ok(directRes.success);
    assert.deepEqual(directRes.value.items, [
      { kind: "size", name: "orphanSelf", segments: ["root", "draw", "fixed", "orphanSelf"] },
      { kind: "size", name: "orphan", segments: ["references", "cycA", "root", "draw", "fixed", "orphan"] },
    ]);
  });

  test("bounds work linearly at N and 2N and skips inactive variants, repeated course copies and repeated references", (): void => {
    const measureChain = (count: number): {
      readonly fixedReads: number;
      readonly channelReads: number;
      readonly inactiveVariantReads: number;
      readonly unreadCount: number;
    } => {
      let fixedReads: number = 0;
      let channelReads: number = 0;
      let inactiveVariantReads: number = 0;

      const units: Record<string, "m"> = {};
      const fixed: Record<string, number> = {};
      const laws: Record<string, IAutoMovieModelDraw["laws"] extends Readonly<Record<string, infer L>> | undefined ? L : never> = {};
      for (let i: number = 0; i < count; ++i) {
        const key: string = `d${i}`;
        units[key] = "m";
        if (i === 0) {
          Object.defineProperty(fixed, key, {
            enumerable: true,
            get(): number {
              fixedReads += 1;
              return 0.5;
            },
          });
        } else {
          laws[key] = { operator: "+", left: { dimension: `d${i - 1}` }, right: 0.01 };
        }
      }

      const channels: { readonly id: string; readonly unit: "share"; readonly range: { readonly least: 0; readonly most: 1 }; readonly rest: 0 }[] = [];
      const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
      const couplings: NonNullable<IAutoMovieModelRig["couplings"]>[number][] = [];
      for (let i: number = 0; i < count; ++i) {
        const chId: string = `c${i}`;
        const chObj = { unit: "share" as const, range: { least: 0 as const, most: 1 as const }, rest: 0 as const };
        Object.defineProperty(chObj, "id", {
          enumerable: true,
          get(): string {
            channelReads += 1;
            return chId;
          },
        });
        channels.push(chObj as typeof channels[number]);
        controls[chId] = { channel: chId };
        if (i > 0) {
          couplings.push({
            type: "table",
            id: `link${i}`,
            leader: { of: `c${i - 1}` },
            follower: { of: chId },
            rows: [
              { leader: 0, follower: 0 },
              { leader: 1, follower: 1 },
            ],
          });
        }
      }

      const inactiveVariant: Record<string, unknown> = {
        when: { axis: "mode", option: "off" },
      };
      Object.defineProperty(inactiveVariant, "controls", {
        enumerable: true,
        get(): unknown {
          inactiveVariantReads += 1;
          return { ghost: { channel: "ghost" } };
        },
      });
      Object.defineProperty(inactiveVariant, "joins", {
        enumerable: true,
        get(): unknown {
          inactiveVariantReads += 1;
          return {};
        },
      });

      const root: IAutoMoviePartUse = {
        draw: {
          family: "chain-guard",
          units,
          fixed,
          laws,
          choices: {
            mode: {
              value: "on",
              options: { on: {}, off: {} },
            },
          },
        },
        part: {
          type: "assembly",
          base: "body",
          uses: {
            body: { part: boxLeaf({ dimension: `d${count - 1}` }) },
          },
          joins: {},
          controls,
          outputs: [
            {
              channel: `c${count - 1}`,
              factor: 1,
              to: { type: "look", part: "body", property: "opacity" },
            },
          ],
          rig: { channels, couplings },
          variants: [inactiveVariant as unknown as IAutoMoviePartAssembly.IVariant],
        },
      };

      const res = AutoMovieGeometryModel.findUnreadNames({ id: `chain-${count}`, root });
      assert.ok(res.success);
      return {
        fixedReads,
        channelReads,
        inactiveVariantReads,
        unreadCount: res.value.items.length,
      };
    };

    const n8 = measureChain(8);
    const n16 = measureChain(16);
    assert.equal(n8.unreadCount, 0);
    assert.equal(n16.unreadCount, 0);
    // Inactive variant body must incur zero reads.
    assert.equal(n8.inactiveVariantReads, 0);
    assert.equal(n16.inactiveVariantReads, 0);
    // Fixed root dimension is read at most a constant number of times independent of chain length N.
    assert.ok(n8.fixedReads <= 4, `expected <= 4 fixed reads at N=8, got ${n8.fixedReads}`);
    assert.equal(n16.fixedReads, n8.fixedReads);
    // Single-pass channel reads stay bounded linearly (<= 4 getter reads per channel), never quadratic.
    assert.ok(n8.channelReads <= 4 * 8, `expected <= 32 channel reads, got ${n8.channelReads}`);
    assert.ok(n16.channelReads <= 4 * 16, `expected <= 64 channel reads, got ${n16.channelReads}`);
    assert.equal(n16.channelReads, 2 * n8.channelReads);

    // Course repetition visits the child leaf once regardless of copy count (8 vs 64).
    const countCourseReads = (copies: number): number => {
      let elementReads: number = 0;
      const baseLeaf = boxLeaf();
      const instrumentedLeaf: IAutoMoviePartLeaf = {
        ...baseLeaf,
        get element(): IAutoMoviePartLeaf["element"] {
          elementReads += 1;
          return baseLeaf.element;
        },
      };
      const res = AutoMovieGeometryModel.findUnreadNames({
        id: `course-${copies}`,
        root: {
          part: {
            type: "assembly",
            base: "row",
            uses: {
              row: {
                part: instrumentedLeaf,
                course: {
                  shape: { type: "line", along: "x", align: "min", length: copies * 0.3 },
                  count: copies,
                },
              },
            },
            joins: {},
          },
        },
      });
      assert.ok(res.success);
      assert.deepEqual(res.value.items, []);
      return elementReads;
    };
    assert.equal(countCourseReads(8), 1);
    assert.equal(countCourseReads(64), 1);

    // Repeated registered `"part-model"` references memoize call-locally: target body is walked once.
    let refElementReads: number = 0;
    const baseRefLeaf = boxLeaf({ dimension: "w" });
    const sharedRef: IAutoMoviePartUse = {
      draw: { family: "spoke", units: { w: "m" } },
      part: {
        ...baseRefLeaf,
        get element(): IAutoMoviePartLeaf["element"] {
          refElementReads += 1;
          return baseRefLeaf.element;
        },
      },
    };
    const uses16: Record<string, IAutoMoviePartUse> = {
      hub: { part: boxLeaf() },
    };
    for (let i: number = 0; i < 16; ++i) {
      uses16[`spoke${i}`] = {
        part: { type: "reference", target: "part-model", id: "spoke" },
        bindings: { w: { dimension: "spokeW" } },
      };
    }
    const repeatedRefs = AutoMovieGeometryModel.findUnreadNames({
      id: "wheel-16",
      root: {
        draw: { family: "wheel", units: { spokeW: "m" }, fixed: { spokeW: 0.02 } },
        part: { type: "assembly", base: "hub", uses: uses16, joins: {} },
      },
      resolve: (id) => (id === "spoke" ? sharedRef : null),
    });
    assert.ok(repeatedRefs.success);
    assert.deepEqual(repeatedRefs.value.items, []);
    assert.equal(refElementReads, 1);

    // Stateless across calls: a fresh call with no memo leakage visits `sharedRef` once again.
    const repeatedAgain = AutoMovieGeometryModel.findUnreadNames({
      id: "wheel-16-again",
      root: {
        draw: { family: "wheel", units: { spokeW: "m" }, fixed: { spokeW: 0.02 } },
        part: { type: "assembly", base: "hub", uses: uses16, joins: {} },
      },
      resolve: (id) => (id === "spoke" ? sharedRef : null),
    });
    assert.ok(repeatedAgain.success);
    assert.equal(refElementReads, 2);

    // Inactive `when` branches across N=8 vs 2N=16 children must never be traversed.
    for (const inactiveCount of [8, 16]) {
      let inactiveReads: number = 0;
      const uses: Record<string, IAutoMoviePartUse> = {
        base: { part: boxLeaf() },
      };
      for (let i: number = 0; i < inactiveCount; ++i) {
        const leaf = boxLeaf();
        uses[`skipped_${i}`] = {
          when: { axis: "mode", option: "off" },
          part: {
            ...leaf,
            get element(): IAutoMoviePartLeaf["element"] {
              ++inactiveReads;
              return leaf.element;
            },
          },
        };
      }
      const pruned = AutoMovieGeometryModel.findUnreadNames({
        id: `inactive-prune-${inactiveCount}`,
        root: {
          draw: {
            family: "pruned",
            units: {},
            choices: { mode: { value: "on", options: { on: {}, off: {} } } },
          },
          part: { type: "assembly", base: "base", uses, joins: {} },
        },
      });
      assert.ok(pruned.success);
      assert.equal(inactiveReads, 0);
    }
  });
});

describe("Unread names across referenced models", (): void => {
  /** A house whose own size "size" is bound to the width of one panel. */
  const binding = (id: string): IAutoMoviePartUse => ({
    draw: { family: "house", units: { size: "m" }, fixed: { size: 0.4 } },
    part: around({ panel: reference(id, { bindings: { width: { dimension: "size" } } }) }),
  });
  const stating = (id: string): IAutoMoviePartUse => ({
    part: around({ panel: reference(id, { values: { width: 0.3 } }) }),
  });

  test("a size reaches its reader through models whose root is a reference", (): void => {
    const width: IAutoMovieModelDraw = { family: "panel", units: { width: "m" } };
    const passing: Readonly<Record<string, IAutoMoviePartUse>> = {
      one: reference("end"),
      two: reference("one"),
      drawn: reference("end", { draw: width }),
    };
    const reads: IAutoMoviePartUse = { draw: width, part: boxLeaf({ dimension: "width" }) };
    const ignores: IAutoMoviePartUse = { draw: width, part: boxLeaf() };
    for (const id of ["end", ...Object.keys(passing)]) {
      for (const root of [stating(id), binding(id)]) {
        assert.deepEqual(unreadOf(root, { ...passing, end: reads }), [], id);
        // Without the last model, what it does with the size is unknown.
        assert.deepEqual(unreadOf(root, passing), [], id);
      }
      assert.deepEqual(unreadOf(stating(id), { ...passing, end: ignores }), [
        size("root", "part", "uses", "panel", "values", "width"),
      ], id);
      assert.deepEqual(unreadOf(binding(id), { ...passing, end: ignores }), [
        size("root", "draw", "fixed", "size"),
        size("root", "part", "uses", "panel", "bindings", "width"),
      ], id);
    }
  });

  test("a size that the use hands on replaces the one that the model states", (): void => {
    const draw: IAutoMovieModelDraw = { family: "panel", units: { width: "m" } };
    const stated: Readonly<Record<string, Omit<IAutoMoviePartUse, "part">>> = {
      draw: { draw: { ...draw, fixed: { width: 0.2 } } },
      values: { draw, values: { width: 0.2 } },
      bindings: { draw, bindings: { width: 0.2 } },
    };
    for (const [field, own] of Object.entries(stated)) {
      const panel: IAutoMoviePartUse = { ...own, part: boxLeaf({ dimension: "width" }) };
      assert.deepEqual(unreadOf(stating("panel"), { panel }), [], field);
      assert.deepEqual(unreadOf(binding("panel"), { panel }), [], field);
      // A size of the draw is a declaration of the model itself. The others only fill one in.
      assert.deepEqual(unreadOf(stating("panel"), { panel: { ...own, part: boxLeaf() } }), [
        size("root", "part", "uses", "panel", "values", "width"),
        ...(field === "draw" ? [size("references", "panel", "root", "draw", "fixed", "width")] : []),
      ], field);
    }
  });

  test("the bindings of a model's root read the sizes that its use hands on", (): void => {
    const draw: IAutoMovieModelDraw = { family: "panel", units: { width: "m" } };
    const bodies = (width: IAutoMovieModelDeclaration.IExpression<string>): readonly IAutoMoviePartUse["part"][] => [
      boxLeaf(width),
      around({ inner: { part: boxLeaf(width) } }),
      reference("end").part,
    ];
    for (const read of [true, false]) {
      const width: IAutoMovieModelDeclaration.IExpression<string> = read ? { dimension: "width" } : 0.2;
      for (const part of bodies(width))
        assert.deepEqual(unreadOf(
          { part: around({ panel: reference("panel", { values: { breadth: 0.3 } }) }) },
          {
            panel: { draw, bindings: { width: { dimension: "breadth" } }, part },
            end: { draw, part: boxLeaf(width) },
          },
        ), read ? [] : [
          size("root", "part", "uses", "panel", "values", "breadth"),
          size("references", "panel", "root", "bindings", "width"),
        ]);
    }
  });

  test("one use that states a size and one that binds it give the same answer in both orders", (): void => {
    const panel: IAutoMoviePartUse = {
      draw: { family: "panel", units: { width: "m" } }, values: { width: 0.2 }, part: boxLeaf(),
    };
    const states: IAutoMoviePartUse = reference("panel", { values: { width: 0.3 } });
    const binds: IAutoMoviePartUse = reference("panel", { bindings: { width: { dimension: "size" } } });
    const draw: IAutoMovieModelDraw = { family: "house", units: { size: "m" }, fixed: { size: 0.4 } };
    const own: UnreadItem = size("root", "draw", "fixed", "size");
    const stated: UnreadItem = size("root", "part", "uses", "states", "values", "width");
    const bound: UnreadItem = size("root", "part", "uses", "binds", "bindings", "width");
    assert.deepEqual(unreadOf({ draw, part: around({ states, binds }) }, { panel }), [own, stated, bound]);
    assert.deepEqual(unreadOf({ draw, part: around({ binds, states }) }, { panel }), [own, bound, stated]);
    // A use that hands on nothing leaves the size of the model, which nobody reads.
    assert.deepEqual(unreadOf({ part: around({ plain: reference("panel"), states }) }, { panel }), [
      size("references", "panel", "root", "values", "width"),
      stated,
    ]);
  });

  test("two models that refer to each other give the same answer in both orders", (): void => {
    const models: Readonly<Record<string, IAutoMoviePartUse>> = {
      hall: { part: around({ next: reference("room", { values: { spare: 0.1 } }) }) },
      room: { part: around({ next: reference("hall") }) },
    };
    const hall: IAutoMoviePartUse = reference("hall");
    const room: IAutoMoviePartUse = reference("room");
    // Inside the room the hall stands within what it refers to, so its size counts as read there.
    assert.deepEqual(unreadOf({ part: around({ hall, room }) }, models), []);
    assert.deepEqual(unreadOf({ part: around({ room, hall }) }, models), []);
    assert.deepEqual(unreadOf({ part: around({ hall }) }, models), [
      size("references", "hall", "root", "part", "uses", "next", "values", "spare"),
    ]);
  });

  test("a replacement draw forwards width without hiding a plain sibling's default", (): void => {
    const draw: IAutoMovieModelDraw = { family: "outer", units: { width: "m" }, fixed: { width: 0.3 } };
    const changed = reference("panel", { draw });
    const plain = reference("panel");
    const panel: IAutoMoviePartUse = {
      draw: { family: "panel", units: { width: "m" } }, values: { width: 0.2 }, part: boxLeaf(),
    };
    const original = size("references", "panel", "root", "values", "width");
    const replacement = size("root", "part", "uses", "changed", "draw", "fixed", "width");
    assert.deepEqual(unreadOf({ part: around({ changed }) }, { panel }), [replacement]);
    for (const [uses, expected] of [
      [{ changed, plain }, [replacement, original]],
      [{ plain, changed }, [original, replacement]],
    ] as const) {
      const root = { part: around(uses) };
      assert.deepEqual(unreadOf(root, { panel }), expected);
      assert.deepEqual(unreadOf(root, { panel: { ...panel, part: boxLeaf({ dimension: "width" }) } }), []);
    }
  });

  test("a size with a unit or a limit alone is not handed on and makes no row active", (): void => {
    const unit: IAutoMovieModelDraw = { family: "outer", units: { width: "m" } };
    const limited: IAutoMovieModelDraw = {
      ...unit, limits: { width: { minimum: 0.1, maximum: 1, unit: "m", source: SOURCE } },
    };
    const models: Readonly<Record<string, IAutoMoviePartUse>> = {
      panel: { draw: { family: "panel", units: { width: "m" } }, values: { width: 0.2 }, part: boxLeaf() },
      paired: {
        draw: {
          family: "paired", units: { width: "m", depth: "m" }, fixed: { depth: 0.3 },
          constraints: [{ terms: { width: 1, depth: 1 }, maximum: 1, reason: "Both fit the frame." }],
        },
        part: boxLeaf(),
      },
    };
    const house = (id: string, draw: IAutoMovieModelDraw): IAutoMoviePartUse =>
      ({ part: around({ panel: reference(id, { draw }) }) });
    for (const draw of [unit, limited]) {
      assert.deepEqual(unreadOf(house("panel", draw), models), [
        size("references", "panel", "root", "values", "width"),
      ]);
      // An occurrence draw replaces the whole target draw, including depth.
      assert.deepEqual(unreadOf(house("paired", draw), models), []);
      const paired = { ...models.paired!.draw!, ...draw, units: { width: "m", depth: "m" } } as const;
      assert.deepEqual(unreadOf(house("paired", paired), models), [
        size("root", "part", "uses", "panel", "draw", "fixed", "depth"),
      ]);
    }
    // With no replacement the original constraint is present, but width
    // is still absent until an occurrence states or binds it.
    assert.deepEqual(unreadOf({ part: around({ panel: reference("paired") }) }, models), [
      size("references", "paired", "root", "draw", "fixed", "depth"),
    ]);
    const given: IAutoMovieModelDraw = { ...unit, fixed: { width: 0.3 } };
    assert.deepEqual(unreadOf(house("panel", given), models), [
      size("root", "part", "uses", "panel", "draw", "fixed", "width"),
    ]);
    assert.deepEqual(unreadOf(house("paired", given), models), [
      size("root", "part", "uses", "panel", "draw", "fixed", "width"),
    ]);
    assert.deepEqual(unreadOf(stating("paired"), models), []);
    // A bound size makes the row active like a stated one.
    assert.deepEqual(unreadOf(binding("paired"), models), []);
  });

  test("the share, course and receiver size of a reference read the enclosing assembly first", (): void => {
    const amount = { dimension: "amount" } as const;
    const rows: readonly {
      readonly unit: "" | "m"; readonly extra: Omit<IAutoMoviePartUse, "part">;
    }[] = [
      { unit: "", extra: { share: amount } },
      { unit: "", extra: { course: { shape: { type: "line", along: "x", align: "min", length: 2 }, count: amount } } },
      { unit: "m", extra: { slot: { demand: { maxSize: { x: amount } } } } },
    ];
    for (const { unit, extra } of rows) {
      const house = (values: Pick<IAutoMoviePartUse, "values">): IAutoMoviePartUse => ({
        draw: { family: "house", units: { amount: unit }, fixed: { amount: 3 } },
        part: around({ tile: reference("tile", { ...extra, ...values }) }),
      });
      const models = { tile: { part: boxLeaf() } };
      assert.deepEqual(unreadOf(house({}), models), []);
      assert.deepEqual(unreadOf(house({ values: { amount: 2 } }), models), [
        size("root", "part", "uses", "tile", "values", "amount"),
      ]);
    }
  });

  test("each use draws an open option from its own seed and sizes", (): void => {
    const trimming: IAutoMovieModelDraw = {
      family: "panel", units: { trim: "m", hem: "m" }, fixed: { hem: 0.01 },
      choices: { style: { options: { plain: {}, trimmed: { fixed: { trim: 0.02 } } } } },
    };
    const edge: IAutoMoviePartUse = {
      when: { axis: "style", option: "trimmed" },
      part: boxLeaf({ operator: "+", left: { dimension: "trim" }, right: { dimension: "hem" } }),
    };
    // The draw of the model alone tells which option a seed takes.
    const seedOf = (trimmed: boolean): number => {
      for (let seed: number = 1; seed <= 64; ++seed) {
        const drawn = AutoMovieGeometryModel.resolveDraw({ ...trimming, seed });
        assert.ok(drawn.success);
        if ((drawn.value.dimensions.trim !== undefined) === trimmed) return seed;
      }
      throw new Error("One of 64 seeds should take each of two options.");
    };
    const [plain, trimmed]: readonly [number, number] = [seedOf(false), seedOf(true)];
    const panel: IAutoMoviePartUse = { draw: trimming, part: around({ edge }) };
    const hem: UnreadItem = size("references", "panel", "root", "draw", "fixed", "hem");
    const seeded = (...seeds: readonly number[]): IAutoMoviePartUse => ({
      part: around(Object.fromEntries(seeds.map((seed, i) => [`panel${i}`, reference("panel", { seed })]))),
    });
    assert.deepEqual(unreadOf(seeded(plain), { panel }), [hem]);
    assert.deepEqual(unreadOf(seeded(trimmed), { panel }), []);
    // A shared analysis would leave the option of the first use to the second one.
    assert.deepEqual(unreadOf(seeded(plain, trimmed), { panel }), []);
    assert.deepEqual(unreadOf(seeded(trimmed, plain), { panel }), []);
    assert.deepEqual(unreadOf(seeded(plain, plain), { panel }), [hem]);
    // A seeded model gives way to a seed that its use states, and to no other one.
    const own: IAutoMoviePartUse = { ...panel, draw: { ...trimming, seed: plain } };
    assert.deepEqual(unreadOf({ seed: trimmed, part: around({ panel: reference("panel") }) }, { panel: own }), [hem]);
    assert.deepEqual(unreadOf(seeded(trimmed), { panel: own }), []);

    const window: IAutoMoviePartUse = {
      draw: {
        family: "window", seed: 1, units: { width: "m", hem: "m" }, fixed: { hem: 0.01 },
        choices: { size: { options: {
          small: { limits: { width: { minimum: 0.1, maximum: 0.5, unit: "m", source: SOURCE } } },
          wide: { limits: { width: { minimum: 0.6, maximum: 2, unit: "m", source: SOURCE } } },
        } } },
      },
      part: around({ edge: { when: { axis: "size", option: "wide" }, part: boxLeaf({ dimension: "hem" }) } }),
    };
    const bound = (...names: readonly ("narrow" | "broad")[]): IAutoMoviePartUse => ({
      draw: {
        family: "house", units: { narrow: "m", broad: "m" },
        fixed: Object.fromEntries(names.map((name) => [name, name === "narrow" ? 0.3 : 0.9])),
      },
      part: around(Object.fromEntries(
        names.map((name) => [name, reference("window", { bindings: { width: { dimension: name } } })]),
      )),
    });
    assert.deepEqual(unreadOf(bound("narrow"), { window }), [
      size("references", "window", "root", "draw", "fixed", "hem"),
    ]);
    assert.deepEqual(unreadOf(bound("broad"), { window }), []);
    assert.deepEqual(unreadOf(bound("narrow", "broad"), { window }), []);
    assert.deepEqual(unreadOf(bound("broad", "narrow"), { window }), []);
  });

  test("a joint and a control count as used where one of two visits uses them", (): void => {
    const arm: IAutoMoviePartUse = {
      draw: { family: "arm", units: { width: "m" } },
      part: {
        ...around({ hand: { part: boxLeaf({ dimension: "width" }) } }),
        joins: {
          elbow: {
            type: "hinge", from: { use: "body", name: "tip" }, to: { use: "hand", name: "base" }, range: [0, 90],
          },
        },
        controls: { bend: { joint: "elbow" }, lamp: { channel: "lamp" } },
        rig: { channels: [{ id: "lamp", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
      },
    };
    const using = (use: string): Pick<IAutoMoviePartAssembly, "controls" | "outputs"> => ({
      controls: { bend: { use, name: "bend" }, lamp: { use, name: "lamp" } },
      outputs: [{ channel: "lamp", factor: 1, to: { type: "look", part: "body", property: "opacity" } }],
    });
    // Only one use states the width, so each gets a visit of its own.
    const robot = (used: "plain" | "sized" | null): IAutoMoviePartUse => ({
      part: {
        ...around({ plain: reference("arm"), sized: reference("arm", { values: { width: 0.3 } }) }),
        ...(used === null ? {} : using(used)),
      },
    });
    for (const used of ["plain", "sized"] as const) assert.deepEqual(unreadOf(robot(used), { arm }), []);
    assert.deepEqual(unreadOf(robot(null), { arm }), [
      { kind: "joint", name: "elbow", segments: ["references", "arm", "root", "part", "joins", "elbow"] },
      { kind: "control", name: "lamp", segments: ["references", "arm", "root", "part", "controls", "lamp"] },
    ]);
  });

  test("a faulty condition is told once although its declaration is visited twice", (): void => {
    const door: IAutoMoviePartUse = {
      draw: { family: "door", units: { width: "m" } },
      part: {
        ...around({ leaf: { part: boxLeaf({ dimension: "width" }) } }),
        variants: [{ when: { axis: "side", option: "left" } }],
      },
    };
    const result = AutoMovieGeometryModel.findUnreadNames({
      id: "house",
      root: { part: around({ plain: reference("door"), sized: reference("door", { values: { width: 0.9 } }) }) },
      resolve: (id) => id === "door" ? door : null,
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.items, []);
    assert.deepEqual(result.warnings?.map(({ kind, severity, value, segments }) => ({ kind, severity, value, segments })), [{
      kind: "reference", severity: "warning", value: "side",
      segments: ["references", "door", "root", "part", "variants", 0, "when", "axis"],
    }]);
  });

  test("copies share a visit where they state the same names, and each value is told at its copy", (): void => {
    for (const count of [8, 16]) {
      let visits: number = 0;
      const leaf: IAutoMoviePartLeaf = boxLeaf({ dimension: "width" });
      const row: IAutoMoviePartUse = {
        draw: { family: "row", units: { width: "m" }, fixed: { width: 0.2 } },
        part: {
          ...leaf,
          get element(): IAutoMoviePartLeaf["element"] {
            ++visits;
            return leaf.element;
          },
        },
        copies: Array.from({ length: count }, (_, i) =>
          ({ key: `${i}`, values: { [i % 2 ? "width" : "spare"]: 0.1 } })),
      };
      assert.deepEqual(unreadOf({ part: around({ row }) }, {}), Array.from({ length: count / 2 }, (_, i) =>
        size("root", "part", "uses", "row", "copies", 2 * i, "values", "spare")));
      assert.equal(visits, 2);
    }
  });

  test("an unknown model counts as reading what it is given and is asked for once", (): void => {
    const house = (id: string): IAutoMoviePartUse => ({
      part: around({
        first: reference(id, { values: { spare: 1 } }),
        second: reference(id, { values: { other: 1 } }),
      }),
    });
    const asked: string[] = [];
    for (const [id, resolve] of [
      ["absent", undefined],
      ["absent", (name: string): null => {
        asked.push(name);
        return null;
      }],
      ["", (name: string): IAutoMoviePartUse => {
        asked.push(name);
        return { part: boxLeaf() };
      }],
    ] as const) {
      const result = AutoMovieGeometryModel.findUnreadNames({
        id: "house", root: house(id), ...(resolve && { resolve }),
      });
      assert.deepEqual(result, { success: true, value: { items: [] } });
    }
    assert.deepEqual(asked, ["absent"]);
  });
});

describe("Unread names against controls written by hand", (): void => {
  type Expression = IAutoMovieModelDeclaration.IExpression<string>;

  test("a use without a seed draws by its path from the seed around it, and a copy by its key", (): void => {
    const draw: IAutoMovieModelDraw = {
      family: "panel", units: { hem: "m" }, fixed: { hem: 0.01 },
      choices: { style: { options: { plain: {}, hemmed: {} } } },
    };
    const panel: IAutoMoviePartUse = {
      draw,
      part: around({ edge: {
        when: { axis: "style", option: "hemmed" }, part: boxLeaf({ dimension: "hem" }),
      } }),
    };
    /** The option that binding takes for a seed, which is a separate draw. */
    const hemmed = (seed: number): boolean => {
      const drawn = AutoMovieGeometryModel.resolveDraw({ ...draw, seed });
      assert.ok(drawn.success);
      return drawn.value.provenance.models.style === "hemmed";
    };
    const seen: Set<boolean> = new Set();
    for (let seed: number = 1; seed <= 16; ++seed) {
      const path = (...names: readonly string[]): readonly string[] => ["house", ...names];
      const nested: number = deriveNumericSeed(seed, ...path("nested"));
      const expected = [
        [hemmed(deriveNumericSeed(seed, ...path("panel"))), ["panel"]],
        [hemmed(deriveNumericSeed(nested, ...path("nested", "panel"))), ["nested", "part", "uses", "panel"]],
        [["a", "b"].some((key) => hemmed(deriveNumericSeed(seed, ...path(`rows[${key}]`)))), ["rows"]],
      ] as const;
      for (const [read] of expected) seen.add(read);
      assert.deepEqual(unreadOf({ seed, part: around({
        panel, nested: { part: around({ panel }) }, rows: { ...panel, copies: [{ key: "a" }, { key: "b" }] },
      }) }, {}), expected.flatMap(([read, at]) =>
        read ? [] : [size("root", "part", "uses", ...at, "draw", "fixed", "hem")]), `seed ${seed}`);
    }
    assert.equal(seen.size, 2);
  });

  test("a shared expression reads the names of the same one written out, with one visit of each node", (): void => {
    let reads: number = 0;
    const sum = (left: Expression, right: Expression): Expression => ({
      operator: "+",
      get left(): Expression {
        ++reads;
        return left;
      },
      right,
    });
    const name: Expression = { dimension: "width" };
    const shared = (depth: number): Expression => {
      let node: Expression = name;
      for (let i: number = 0; i < depth; ++i) node = sum(node, node);
      return node;
    };
    const written = (depth: number): Expression =>
      depth === 0 ? name : sum(written(depth - 1), written(depth - 1));
    const draw: IAutoMovieModelDraw = {
      family: "box", units: { width: "m", spare: "m" }, fixed: { width: 0.1, spare: 0.1 },
    };
    const count = (expression: Expression): number => {
      reads = 0;
      assert.deepEqual(unreadOf({ draw, part: boxLeaf(expression) }, {}), [size("root", "draw", "fixed", "spare")]);
      return reads;
    };
    assert.deepEqual([count(shared(4)), count(shared(8))], [4, 8]);
    assert.deepEqual([count(written(4)), count(written(8))], [2 ** 4 - 1, 2 ** 8 - 1]);

    // Two scopes read the one expression, each its own size of that name.
    const twice: Expression = shared(2);
    const house = (outer: Expression): IAutoMoviePartUse => ({
      draw: { family: "house", units: { width: "m" }, fixed: { width: 0.2 } },
      part: around({ plain: { part: boxLeaf(outer) }, own: { draw, part: boxLeaf(twice) } }),
    });
    const spare: UnreadItem = size("root", "part", "uses", "own", "draw", "fixed", "spare");
    assert.deepEqual(unreadOf(house(twice), {}), [spare]);
    assert.deepEqual(unreadOf(house(0.2), {}), [size("root", "draw", "fixed", "width"), spare]);
  });

  test("a rank reads every key and value, at a tie, at either end and after its return", (): void => {
    const names: readonly string[] = ["low", "high", "first", "second", "third", "spare"];
    const draw: IAutoMovieModelDraw = {
      family: "stack",
      units: Object.fromEntries(names.map((name) => [name, "m"])),
      fixed: Object.fromEntries(names.map((name) => [name, 0.1])),
    };
    const read = (name: string): Expression => ({ dimension: name });
    const low: Expression = read("low");
    for (const index of [0, 2, 1, 0]) {
      // The first two keys are one node, so they tie, and the third is as large.
      const ranked: Expression = {
        function: "ordered", by: [low, low, read("high")],
        values: [read("first"), read("second"), read("third")], index,
      };
      const apart: Expression = {
        function: "ordered", by: [read("low"), read("low"), read("high")],
        values: [read("first"), read("second"), read("third")], index,
      };
      for (const width of [ranked, apart])
        assert.deepEqual(unreadOf({ draw, part: boxLeaf(width) }, {}), [size("root", "draw", "fixed", "spare")]);
    }
  });

  test("a coefficient of zero and a rejected row read no more than none", (): void => {
    const own = { width: 0.2, spare: 0.1 } as const;
    const unread = (constraints?: IAutoMovieModelDraw["constraints"]): readonly string[] => unreadOf({
      draw: { family: "box", units: { width: "m", spare: "m" }, fixed: own, ...(constraints && { constraints }) },
      part: boxLeaf(),
    }, {}).map(({ name }) => name);
    const reason: string = "Both fit the frame.";
    const alone: readonly string[] = unread([{ terms: { width: 1 }, maximum: 1, reason }]);
    assert.deepEqual(alone, ["spare"]);
    for (const none of [0, { operator: "-", left: 1, right: 1 } as const])
      assert.deepEqual(unread([{ terms: { width: 1, spare: none }, maximum: 1, reason }]), alone);
    assert.deepEqual(unread([{ terms: { width: 1, spare: 1 }, maximum: 1, reason }]), []);

    const omitted: readonly string[] = unread();
    assert.deepEqual(omitted, ["width", "spare"]);
    const row = (value: number) => unread([{
      requires: [{ name: "panels", value, least: 1, reason }],
      terms: { width: 1, spare: 1 }, maximum: 1, reason,
    }]);
    for (const value of [0, 1.5]) assert.deepEqual(row(value), omitted);
    assert.deepEqual(row(1), []);
    // A quotient by zero has no value, so its row bounds nothing.
    assert.deepEqual(unread([{
      terms: { width: 1, spare: { operator: "/", left: 1, right: 0 } }, maximum: 1, reason,
    }]), omitted);
  });

  test("a row of a model reads the size that its use binds, and is left out without one", (): void => {
    const panel: IAutoMoviePartUse = {
      draw: {
        family: "panel", units: { width: "m", spare: "m" }, fixed: { spare: 0.1 },
        constraints: [{ terms: { width: 1, spare: 1 }, maximum: 1, reason: "Both fit the frame." }],
      },
      part: boxLeaf(),
    };
    const house = (extra: Omit<IAutoMoviePartUse, "part">): IAutoMoviePartUse => ({
      draw: { family: "house", units: { opening: "m" }, fixed: { opening: 0.4 } },
      part: around({ panel: reference("panel", extra) }),
    });
    assert.deepEqual(unreadOf(house({ bindings: { width: { dimension: "opening" } } }), { panel }), []);
    assert.deepEqual(unreadOf(house({}), { panel }), [
      size("root", "draw", "fixed", "opening"), size("references", "panel", "root", "draw", "fixed", "spare"),
    ]);
  });

  test("a control is read by each axis of a ball that it narrows", (): void => {
    const free: IAutoMovieRigFreedom = { range: { least: -30, most: 30 }, rest: 0 };
    const narrowed: IAutoMovieRigFreedom = {
      ...free,
      rangeBy: { coordinate: { of: "tight" }, rows: [{ at: 0, least: -30, most: 30 }, { at: 1, least: -5, most: 5 }] },
    };
    const root = (axis?: "x" | "y" | "twist"): IAutoMoviePartUse => ({ part: {
      ...around({ arm: { part: boxLeaf() } }),
      joins: { shoulder: {
        type: "ball", from: { use: "body", name: "tip" }, to: { use: "arm", name: "base" }, drive: "passive",
        axis: { x: 0, y: 0, z: 1 }, side: { x: 1, y: 0, z: 0 },
        x: free, y: free, twist: free, ...(axis && { [axis]: narrowed }),
      } },
      controls: { tight: { channel: "tight" } },
      rig: { channels: [{ id: "tight", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
    } });
    for (const axis of ["x", "y", "twist"] as const) assert.deepEqual(unreadOf(root(axis), {}), [], axis);
    assert.deepEqual(unreadOf(root(), {}), [
      { kind: "control", name: "tight", segments: ["root", "part", "controls", "tight"] },
    ]);
  });

  test("models that share one model visit it once, name what a written-out tree names and follow an edit back", (): void => {
    let visits: number = 0;
    const panel = (width: Expression, guarded: boolean): IAutoMoviePartUse => {
      const leaf: IAutoMoviePartLeaf = boxLeaf(width);
      const counted: IAutoMoviePartLeaf = {
        ...leaf,
        get element(): IAutoMoviePartLeaf["element"] {
          ++visits;
          return leaf.element;
        },
      };
      return {
        draw: { family: "panel", units: { width: "m", spare: "m" }, fixed: { spare: 0.1 } },
        part: around({ board: {
          ...(guarded && { enabled: { operator: ">", left: { dimension: "width" }, right: 0.1 } as const }), part: counted,
        } }),
      };
    };
    const values = { width: 0.3 } as const;
    const read = (width: Expression, guarded: boolean, written: boolean) => {
      visits = 0;
      const asked: string[] = [];
      const own: IAutoMoviePartUse = panel(width, guarded);
      const side: IAutoMoviePartUse = {
        part: around({ panel: written ? { ...own, values } : reference("panel", { values }) }),
      };
      const models: Readonly<Record<string, IAutoMoviePartUse>> = { left: side, right: side, panel: own };
      const result = AutoMovieGeometryModel.findUnreadNames({
        id: "house",
        root: { part: around(written ? { left: side, right: side } : { left: reference("left"), right: reference("right") }) },
        resolve: (id) => {
          asked.push(id);
          return models[id] ?? null;
        },
      });
      assert.ok(result.success);
      return { items: result.value.items, visits, asked };
    };
    const names = ({ items }: ReturnType<typeof read>): readonly string[] =>
      [...new Set(items.map(({ kind, name }) => `${kind} ${name}`))].sort();
    const width: Expression = { dimension: "width" };

    // The use that states a guard is judged by its own sizes, so its analysis is not shared.
    const [first, guarded] = [read(width, false, false), read(width, true, false)];
    assert.deepEqual([first.visits, guarded.visits], [1, 2]);
    for (const { asked } of [first, guarded]) assert.deepEqual(asked, ["left", "panel", "right"]);
    assert.deepEqual(first.items, [size("references", "panel", "root", "draw", "fixed", "spare")]);

    const tree = read(width, false, true);
    assert.deepEqual([tree.visits, tree.asked], [2, []]);
    assert.deepEqual(tree.items, ["left", "right"].map((name) =>
      size("root", "part", "uses", name, "part", "uses", "panel", "draw", "fixed", "spare")));
    assert.deepEqual(names(first), names(tree));

    const edited = read(0.2, false, false);
    assert.deepEqual(names(edited), ["size spare", "size width"]);
    assert.deepEqual(names(edited), names(read(0.2, false, true)));
    assert.deepEqual(read(width, false, false), first);
  });
});

test("a slot expression consumes its enclosing name and falls back only without that name", () => {
  const models = { tile: { part: boxLeaf() } };
  for (const [parent, local] of [[0.1, 0.3], [0.3, 0.1], [undefined, 0.3]] as const) {
    const root: IAutoMoviePartUse = {
      ...(parent !== undefined && { draw: { family: "house", units: { amount: "m" }, fixed: { amount: parent } } }),
      part: around({ tile: reference("tile", {
        values: { amount: local },
        slot: { demand: { maxSize: { x: { dimension: "amount" } } } },
      }) }),
    };
    assert.deepEqual(unreadOf(root, models), parent === undefined ? [] :
      [size("root", "part", "uses", "tile", "values", "amount")]);
  }
});
