import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { StatementField } from "./StatementField";
import type { StatementFields } from "./StatementFields";

const value: StatementField = { type: "value" };
const sided: StatementField = { type: "value", sided: true };
const moment: StatementField = { type: "moment" };
const interval: StatementField = { type: "interval" };
const window: StatementField = { type: "window" };
const frame: StatementField = { type: "frame" };
const coordinate: StatementField = { type: "coordinate" };
const body: StatementField = { type: "body" };
const set: StatementField = { type: "set" };
const statement: StatementField = { type: "statement" };
const measure: StatementField = { type: "measure" };
const predicate: StatementField = { type: "predicate" };
const number = (bounds: AutoMovieGeometryRigReadingOperations.INumberBounds = {}): StatementField => ({
  type: "number",
  bounds,
});
const scalar = (bounds: AutoMovieGeometryRigReadingOperations.INumberBounds = {}): StatementField => ({
  type: "scalar",
  bounds,
});
const list = (of: StatementField): StatementField => ({ type: "list", of });
const record = (fields: StatementFields): StatementField => ({
  type: "record",
  fields,
});
const union = (of: Readonly<Record<string, StatementFields>>): StatementField => ({
  type: "union",
  of,
});
const place = (axes: string): StatementField => ({
  type: "vector",
  holds: "place",
  axes,
});
const direction = (axes: string): StatementField => ({
  type: "vector",
  holds: "direction",
  axes,
});
const spin = (axes: string): StatementField => ({
  type: "vector",
  holds: "spin",
  axes,
});
const axis = (axes: string): StatementField => ({
  type: "vector",
  holds: "direction",
  axes,
  unit: true,
});

const least0: AutoMovieGeometryRigReadingOperations.INumberBounds = { least: 0 };
const above0: AutoMovieGeometryRigReadingOperations.INumberBounds = { above: 0 };
const share: AutoMovieGeometryRigReadingOperations.INumberBounds = { least: 0, most: 1 };
const node: StatementFields = { id: value, location: value };
const wish: StatementFields = {
  ...node,
  rank: number(),
  weight: number(above0),
};
const tolerance: StatementField = record({
  distance: number(above0),
  angle: number(above0),
  time: number(above0),
});
const eased: StatementFields = {
  peak: number({ least: 1 / 3, most: 2 / 3 }),
  passes: number({ above: 0, most: 1 }),
};
const pace: StatementField = union({
  fastest: {
    speed: number(above0),
    acceleration: number(above0),
    braking: number(above0),
    jerk: number(above0),
  },
  eased,
  even: { ramp: number(least0) },
  keyed: {},
  damped: { frequency: number(above0) },
});
const approach: StatementField = record({
  from: moment,
  pace: union({ eased }),
  overlap: number({ least: 0, most: 0.5 }),
  straight: number(share),
  own: list(
    record({
      coordinate,
      from: moment,
      later: number(),
      pace: union({ eased }),
      beside: list(
        record({
          from: moment,
          to: moment,
          change: number(),
          pace: union({ eased }),
        }),
      ),
    }),
  ),
});
const edge: StatementField = record({
  over: number(least0),
  clear: number(least0),
  speed: number(least0),
  speedTolerance: number(above0),
  stiff: list(coordinate),
  approach,
});
const bound: StatementField = { type: "bounds" };
const attitude: StatementField = union({
  free: {},
  along: {
    axis: axis("frame"),
    upright: axis("frame"),
    heading: { type: "scalar", bounds: {} },
    bank: scalar(),
    balanced: value,
  },
  keyed: {
    keys: list(
      record({
        at: moment,
        rotation: { type: "rotation", axes: "in", of: "frame" },
        rate: spin("in"),
        incoming: record({
          rotation: { type: "rotation", axes: "in", of: "frame" },
          rate: spin("in"),
        }),
      }),
    ),
    balanced: value,
  },
});
const keys: StatementField = list(
  record({ at: moment, values: { type: "values" } }),
);
const lengths: StatementField = record({
  x: number(),
  y: number(),
  z: number(),
  along: record({ direction: direction("in"), distance: number() }),
});
const tied: StatementField = union({
  coordinate: { coordinate },
  direction: { relation: statement, direction: value },
});
const tie: StatementFields = {
  while: list(record({ coordinate: tied, range: value })),
  at: value,
  oneWay: value,
};

/**
 * What every field of every statement holds, in the order of the interfaces.
 *
 * It is the only place that knows it. Whoever reads a statement walks this table, so a field
 * that nobody reads cannot pass.
 */
export const STATEMENT_FIELDS: Readonly<Record<string, StatementFields>> = {
  instant: {
    ...node,
    at: union({
      second: { second: number(least0) },
      event: { that: predicate, after: moment },
    }),
    bounds: list(
      record({
        after: moment,
        least: number(),
        most: number(),
        prefers: { type: "duration", bounds: {} },
        exactZero: value,
      }),
    ),
  },
  base: {
    ...node,
    body,
    during: interval,
    keys,
    root: record({
      in: frame,
      keys: list(
        record({ at: moment, place: { type: "transform", axes: "in" } }),
      ),
    }),
    phasePose: record({
      support: frame,
      pelvisRollLimitDeg: number(least0),
      blendIn: number(least0),
      blendOut: number(least0),
      chains: list(
        record({
          upper: value,
          bend: value,
          end: value,
          pole: record({ x: number(), y: number(), z: number() }),
          sites: value,
        }),
      ),
      keys: list(
        record({
          name: value,
          at: moment,
          beatDuration: number(above0),
          stationStart: number(),
          advanceUnit: number(),
          elevationStart: number(),
          elevationDelta: number(),
          root: record({
            progress: number(),
            offset: record({ x: number(), y: number(), z: number() }),
            yaw: number(),
            pitch: number(),
            roll: number(),
          }),
          channels: list(
            record({
              of: value,
              axis: value,
              value: number(),
              slope: number(),
              relative: value,
            }),
          ),
          targets: list(
            record({
              chain: value,
              site: value,
              mode: value,
              progress: number(),
              offset: record({ x: number(), y: number(), z: number() }),
              lift: number(),
              elevation: number(),
              pitch: number(),
              roll: number(),
              yaw: number(),
            }),
          ),
          aims: list(
            record({
              link: value,
              target: record({ x: number(), y: number(), z: number() }),
              forward: record({ x: number(), y: number(), z: number() }),
              up: record({ x: number(), y: number(), z: number() }),
              pole: record({ x: number(), y: number(), z: number() }),
              offset: record({ x: number(), y: number(), z: number() }),
              twist: number(),
              weight: number(share),
            }),
          ),
        }),
      ),
      writesRoot: value,
    }),
    pace,
    symmetry: value,
    ramp: { type: "until", bounds: least0 },
    correction: record({
      by: list(coordinate),
      root: value,
      costs: list(record({ coordinate, cost: number(above0) })),
      fade: record({ before: number(least0), after: number(least0) }),
    }),
  },
  relation: {
    ...wish,
    during: interval,
    a: frame,
    b: frame,
    meet: value,
    hold: { type: "directions", axes: "a" },
    begin: edge,
    end: edge,
    lead: scalar(share),
    load: union({
      share: { share: scalar(share) },
      force: { normal: scalar() },
    }),
    friction: number(least0),
    closes: number(least0),
    cord: record({ at: scalar(least0) }),
    tolerance,
    except: list(record({ from: moment, to: moment, end: edge, begin: edge, every: value })),
  },
  coupling: {
    ...node,
    during: interval,
    tie: union({
      sum: {
        ...tie,
        terms: list(
          record({
            coordinate: tied,
            factor: number(),
            count: value,
            table: value,
            times: tied,
          }),
        ),
        range: value,
      },
      table: {
        ...tie,
        leader: tied,
        follower: tied,
        rows: value,
        repeats: value,
      },
    }),
  },
  goal: {
    ...wish,
    when: window,
    aim: union({
      frame: {
        in: frame,
        frame,
        hold: { type: "directions", axes: "in" },
        velocity: record({ linear: direction("in"), angular: spin("in") }),
        turns: record({
          axis: { type: "vector", holds: "spin", axes: "in", unit: true },
          count: number({ whole: true }),
        }),
        tolerance,
        speedTolerance: number(above0),
        turnTolerance: number(above0),
      },
      measure: { measure, within: bound, tolerance: number(above0) },
    }),
    approach,
    by: list(coordinate),
    roots: list(body),
    required: value,
  },
  path: {
    ...wish,
    during: interval,
    course: union({
      points: {
        frame,
        in: frame,
        points: list(
          record({
            place: place("in"),
            shift: lengths,
            at: moment,
            velocity: direction("in"),
            incoming: record({ place: place("in"), velocity: direction("in") }),
            corner: value,
          }),
        ),
        attitude,
        round: number(least0),
      },
      route: {
        frame,
        in: frame,
        pieces: sided,
        round: number(least0),
        onto: list(body),
        attitude,
      },
      surface: {
        frame,
        on: frame,
        places: list(record({ place: sided, at: moment })),
        attitude,
      },
      rate: { coordinate, rate: scalar() },
    }),
    pace,
    tolerance,
  },
  keys: { ...wish, body, keys, pace, symmetry: value, tolerance },
  influence: {
    ...node,
    when: window,
    law: union({
      force: {
        at: frame,
        in: frame,
        force: direction("in"),
        moment: spin("in"),
        size: scalar(),
      },
      impulse: {
        at: frame,
        in: frame,
        impulse: direction("in"),
        moment: spin("in"),
      },
      field: {
        on: set,
        in: frame,
        even: direction("in"),
        central: number(),
        size: scalar(),
      },
      fluid: {
        on: set,
        surface: frame,
        bounded: value,
        waves: value,
        density: number(above0),
        viscosity: number(least0),
        flow: direction("surface"),
        shear: record({ reference: number(above0), exponent: number(least0) }),
        gusts: record({
          intensity: number(least0),
          length: number(above0),
          seed: value,
        }),
        size: scalar(),
        water: record({
          environment: value,
          path: value,
          level: scalar(),
          // The compiler has already resolved the banks and bed of this occurrence.
          volume: value,
        }),
      },
      tie: {
        a: frame,
        b: frame,
        over: list(frame),
        length: scalar(above0),
        stretch: number(above0),
        damping: number(least0),
        breaks: number(above0),
      },
    }),
  },
  addition: {
    ...node,
    during: interval,
    on: list(
      union({
        coordinate: { coordinate, factor: number(), delay: number() },
        frame: {
          frame,
          in: frame,
          move: direction("in"),
          turn: spin("in"),
          delay: number(),
        },
      }),
    ),
    law: union({
      wave: { period: scalar(above0), phase: number(), sines: value },
      noise: {
        seed: value,
        frequency: number(above0),
        parts: number({ least: 1, whole: true }),
      },
      keys: { curve: scalar() },
      decay: {
        from: moment,
        frequency: number(above0),
        damping: number(above0),
        start: value,
      },
      lag: { of: coordinate, delay: number(least0) },
    }),
    size: scalar(),
    follows: record({
      measure,
      factors: list(record({ at: number(), factor: number(least0) })),
    }),
    ramp: number(least0),
  },
  manner: {
    ...node,
    body,
    during: interval,
    of: list(statement),
    values: value,
    shift: record({
      time: number(),
      place: record({ x: number(), y: number(), z: number() }),
      free: number(least0),
    }),
    seed: value,
  },
  meeting: {
    ...node,
    during: interval,
    a: set,
    b: set,
    law: union({
      clear: { margin: number(least0), yields: value },
      solid: {
        depth: number(least0),
        rebound: number(least0),
        friction: number(least0),
        moves: value,
      },
      pass: { resists: number(least0) },
      stick: { breaks: number(above0) },
    }),
    rank: number(),
  },
  replace: {
    ...node,
    at: moment,
    ends: list(body),
    begins: list(record({ body, at: frame })),
  },
  set: {
    ...node,
    occurrence: value,
    axis: value,
    to: value,
    at: moment,
  },
  lock: {
    ...node,
    during: interval,
    coordinates: list(coordinate),
    while: predicate,
  },
  cut: {
    ...node,
    during: interval,
    body,
    loose: value,
    along: union({
      line: { places: value, into: value },
      edge: { from: frame, to: frame },
    }),
  },
  release: {
    ...node,
    during: interval,
    body,
    joints: value,
    toward: record({ stiffness: number(above0), damping: number(least0) }),
  },
  shape: { ...node, during: interval, body, loose: value, rest: value },
  condition: { ...node, when: window, that: predicate, required: value },
};
