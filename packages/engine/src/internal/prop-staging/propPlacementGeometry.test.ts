import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieConstraintViolation,
  IAutoMoviePassageBlockage,
  IAutoMoviePropBox,
  IAutoMoviePropPlacement,
  IAutoMoviePropRelation,
  IAutoMovieValidatePropPlacementGeometry,
} from "@automovie/interface";

import { createModel } from "../../../../../tooling/test-runner/src/support/engine/createModel";
import { propEnvironment } from "../../../../../tooling/test-runner/src/support/engine/propEnvironment";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import type { IStagedProp } from "./IStagedProp";
import { boxContains } from "./boxContains";
import { propBoxAxisIsSound } from "./propBoxAxisIsSound";
import { soundBox } from "./soundBox";
import { validateBox } from "./validateBox";
import { validateClearances } from "./validateClearances";
import { validateOccupancy } from "./validateOccupancy";
import { validateOverlaps } from "./validateOverlaps";
import { validatePropPlacementGeometry } from "./validatePropPlacementGeometry";

function box(left: number, right: number): IAutoMoviePropBox {
  return { min: { x: left, y: 0, z: 0 }, max: { x: right, y: 1, z: 1 } };
}

function placement(
  relations: IAutoMoviePropRelation[] = [],
): IAutoMoviePropPlacement {
  return { footprint: box(0, 1), clearance: [], relations };
}

function staged(
  node: string,
  index: number,
  occupancy: IAutoMoviePropBox,
  claims?: IAutoMoviePropPlacement,
): IStagedProp {
  return {
    prop: {
      node,
      model: { ...createModel(null), id: node },
      articulation: null,
      ...(claims === undefined ? {} : { placement: claims }),
    },
    index,
    piece: { node, model: node, position: occupancy.min },
    located: null,
    occupancy,
  };
}

function admitted(
  entry: IStagedProp,
): IAutoMovieValidatePropPlacementGeometry.IPropsEntry {
  const { prop, index, piece, located }: IStagedProp = entry;
  return { prop, index, piece, located, forged: true, unique: true };
}

function range(
  path: string,
  expected: string,
  value: unknown,
): IAutoMovieConstraintViolation {
  return { kind: "range", severity: "error", path, expected, value };
}

test("propBoxAxisIsSound reads only the requested axis and requires positive extent", (): void => {
  const volume: IAutoMoviePropBox = {
    min: { x: -2, y: 3, z: 4 },
    max: { x: -1, y: 3, z: 2 },
  };

  assert.equal(propBoxAxisIsSound(volume, "x"), true);
  assert.equal(propBoxAxisIsSound(volume, "y"), false);
  assert.equal(propBoxAxisIsSound(volume, "z"), false);
});

test("soundBox requires positive width, height, and depth", (): void => {
  const unit: IAutoMoviePropBox = box(0, 1);
  assert.equal(soundBox(unit), true);

  for (const axis of ["x", "y", "z"] as const)
    assert.equal(
      soundBox({ ...unit, max: { ...unit.max, [axis]: 0 } }),
      false,
      axis,
    );
});

test("validateBox appends every failing axis in coordinate order", (): void => {
  const out: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  validateBox(box(-1, 1), "$input.footprint", out);
  validateBox(
    { min: { x: 2, y: 3, z: 4 }, max: { x: 2, y: 1, z: -1 } },
    "$input.clearance[1]",
    out,
  );

  assert.deepEqual(out.items, [
    range("$input.clearance[1].x", "x bounds must have min < max", {
      min: 2,
      max: 2,
    }),
    range("$input.clearance[1].y", "y bounds must have min < max", {
      min: 3,
      max: 1,
    }),
    range("$input.clearance[1].z", "z bounds must have min < max", {
      min: 4,
      max: -1,
    }),
  ]);
});

test("boxContains accepts touching faces and one nanometre of slack on all axes", (): void => {
  const outer: IAutoMoviePropBox = box(0, 1);
  assert.equal(boxContains(outer, outer), true);
  assert.equal(
    boxContains(outer, {
      min: { x: -1e-9, y: -1e-9, z: -1e-9 },
      max: { x: 1 + 1e-9, y: 1 + 1e-9, z: 1 + 1e-9 },
    }),
    true,
  );

  for (const axis of ["x", "y", "z"] as const) {
    assert.equal(
      boxContains(outer, { ...outer, min: { ...outer.min, [axis]: -2e-9 } }),
      false,
      "underflow on " + axis,
    );
    assert.equal(
      boxContains(outer, { ...outer, max: { ...outer.max, [axis]: 1 + 2e-9 } }),
      false,
      "overflow on " + axis,
    );
  }
});

test("validateOverlaps exempts only the named contact pair and allows face contact", (): void => {
  const out: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  validateOverlaps(
    [
      staged("a", 1, box(0, 1), placement()),
      staged(
        "b\u0000c",
        3,
        box(0.5, 1.5),
        placement([
          {
            kind: "attached",
            target: { kind: "prop-affordance", prop: "a", affordance: "socket" },
          },
        ]),
      ),
      staged("a\u0000b", 5, box(3, 4), placement()),
      staged("c", 8, box(3.5, 4.5), placement()),
      staged("touching", 9, box(4.5, 5.5), placement()),
      staged("without-claims", 10, box(3.5, 4)),
    ],
    out,
  );

  // A delimiter cannot distinguish ("a", "b\u0000c") from ("a\u0000b", "c").
  assert.deepEqual(out.items, [
    range(
      "$input.props[8].placement.footprint",
      'staged occupancy overlaps prop "a\u0000b", which declares no contact with it',
      "a\u0000b",
    ),
  ]);
});

test("validateClearances checks sound world boxes for other props' interior occupancy", (): void => {
  const out: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  const swing: IStagedProp = staged("door", 2, box(12.5, 13), {
    ...placement(),
    footprint: box(1.25, 1.5),
    clearance: [{ ...box(2, 1), id: "inverted" }, { ...box(1, 2), id: "swing" }],
  });
  swing.piece.position = { x: 10, y: 0, z: 0 };
  swing.piece.scale = { x: 2, y: 1, z: 1 };

  validateClearances(
    [
      swing,
      staged("touch-min", 3, box(11, 12), placement()),
      staged("coat", 5, box(12.5, 13)),
      staged("chair", 6, box(13.5, 14), placement()),
      staged("touch-max", 7, box(14, 15), placement()),
    ],
    out,
  );

  assert.deepEqual(out.items, [
    range(
      "$input.props[2].placement.clearance[1]",
      'clearance "swing" intersects staged prop "coat"',
      "coat",
    ),
    range(
      "$input.props[2].placement.clearance[1]",
      'clearance "swing" intersects staged prop "chair"',
      "chair",
    ),
  ]);
});

test("validateOccupancy accepts an exact opening fill and exempts only that opening", (): void => {
  const environment: IAutoMovieBuiltEnvironment = propEnvironment();
  const out: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  const exact: IAutoMoviePropBox = {
    min: { x: 3.5, y: 0, z: -0.05 },
    max: { x: 4.5, y: 2, z: 0.05 },
  };
  const entry: IStagedProp = staged(
    "door",
    4,
    exact,
    placement([
      {
        kind: "in-space",
        target: { kind: "space", environment: "house", space: "room" },
      },
      {
        kind: "fill-opening",
        target: { kind: "opening", environment: "house", opening: "doorway" },
      },
    ]),
  );
  validateOccupancy(
    entry,
    environment,
    out,
    (bounds: IAutoMoviePropBox): IAutoMoviePassageBlockage[] => {
      assert.deepEqual(bounds, exact);
      return [
        { kind: "opening", id: "doorway" },
        { kind: "opening", id: "arch" },
        { kind: "connector", id: "doorway" },
      ];
    },
  );

  assert.deepEqual(out.items, [
    range(
      "$input.props[4].placement",
      'staged occupancy blocks opening "arch"',
      "arch",
    ),
    range(
      "$input.props[4].placement",
      'staged occupancy blocks connector "doorway"',
      "doorway",
    ),
  ]);
});

test("validateOccupancy locates room and opening overruns on their own relations", (): void => {
  const environment: IAutoMovieBuiltEnvironment = propEnvironment();
  const out: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  const entry: IStagedProp = staged(
    "door",
    7,
    box(4, 5.25),
    placement([
      {
        kind: "in-space",
        target: { kind: "space", environment: "house", space: "unknown" },
      },
      {
        kind: "in-space",
        target: { kind: "space", environment: "house", space: "room" },
      },
      {
        kind: "fill-opening",
        target: { kind: "opening", environment: "other", opening: "doorway" },
      },
      {
        kind: "fill-opening",
        target: { kind: "opening", environment: "house", opening: "doorway" },
      },
    ]),
  );
  validateOccupancy(entry, environment, out, (): IAutoMoviePassageBlockage[] => []);

  assert.deepEqual(out.items, [
    range(
      "$input.props[7].placement.relations[1].target.space",
      'staged occupancy leaves logical space "room"',
      "room",
    ),
    range(
      "$input.props[7].placement.relations[3].target.opening",
      'staged occupancy does not fit the fill element of opening "doorway"',
      "doorway",
    ),
  ]);
});

test("validatePropPlacementGeometry measures only admitted pieces and includes occupants without claims", (): void => {
  const out: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  const keeper: IStagedProp = staged("cabinet", 2, box(0, 1), {
    ...placement(),
    clearance: [{ ...box(0, 1), id: "swing" }],
  });
  validatePropPlacementGeometry({
    entries: [
      admitted(keeper),
      {
        ...admitted(staged("unforged", 4, box(0, 1), placement())),
        forged: false,
      },
      {
        ...admitted(staged("ambiguous", 5, box(0, 1), placement())),
        unique: false,
      },
      {
        ...admitted(staged("unstaged", 6, box(0, 1), placement())),
        piece: undefined,
      },
      admitted(
        staged("flat", 7, box(0.5, 0.5), {
          ...placement(),
          footprint: box(0, 0),
        }),
      ),
      admitted(staged("chair", 9, box(0.5, 0.9))),
    ],
    environments: new Map<string, IAutoMovieBuiltEnvironment>(),
    out,
  });

  assert.deepEqual(out.items, [
    range(
      "$input.props[2].placement.clearance[0]",
      'clearance "swing" intersects staged prop "chair"',
      "chair",
    ),
  ]);
});

test("validatePropPlacementGeometry judges a unique building citation without an in-space claim", (): void => {
  const environment: IAutoMovieBuiltEnvironment = propEnvironment();
  const out: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  const fill: IAutoMoviePropRelation = {
    kind: "fill-opening",
    target: { kind: "opening", environment: "house", opening: "doorway" },
  };
  const otherBuilding: IAutoMoviePropRelation = {
    kind: "against-boundary",
    target: { kind: "boundary", environment: "other", boundary: "room-wall" },
  };
  validatePropPlacementGeometry({
    entries: [
      admitted(staged("leaf", 1, box(8, 9), placement([fill]))),
      admitted(
        staged("ambiguous-leaf", 2, box(10, 11), placement([fill, otherBuilding])),
      ),
    ],
    environments: new Map([["house", environment], ["other", propEnvironment("other")]]),
    out,
  });

  assert.deepEqual(out.items, [
    range(
      "$input.props[1].placement.relations[0].target.opening",
      'staged occupancy does not fit the fill element of opening "doorway"',
      "doorway",
    ),
  ]);
});
