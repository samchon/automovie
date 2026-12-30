import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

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
