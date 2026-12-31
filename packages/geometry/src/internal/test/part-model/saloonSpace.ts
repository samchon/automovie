import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartOpening,
  IAutoMoviePartPort,
  IAutoMoviePartSpace,
} from "@automovie/interface";

/**
 * Two rooms of 4 m by 4 m that share the wall at `x = 4`, with two leaves of 0.45 m by 1.2 m
 * by 40 mm that swing in a hole of 0.9 m by 2 m, 0.4 m above the floor, and no fixed frame.
 */
export function saloonSpace(
  id: string, options: ISaloonOptions = {},
): Omit<IAutoMoviePartSpace, "layout"> & { readonly layout: IAutoMovieEnvironmentDeclaration } {
  return {
    type: "space",
    id,
    layout: saloonPlan(id, options),
    places: [
      {
        name: "crate",
        frame: { xyz: [1, 0, 1], xyzw: [0, 0, 0, 1] },
        use: { part: crate() },
      },
    ],
    openings: [{ ...saloonOpening(), ...options.fills }],
  };
}

interface ISaloonOptions {
  readonly building?: Partial<IAutoMovieEnvironmentBuilding>;
  readonly level?: Partial<IAutoMovieEnvironmentLevel>;
  readonly opening?: Partial<IAutoMovieEnvironmentOpening>;
  readonly fills?: Partial<IAutoMoviePartOpening>;
  readonly place?: Extract<
    IAutoMovieEnvironmentDeclaration["entries"][number],
    { type: "place" }
  >["place"];
  readonly entries?: IAutoMovieEnvironmentDeclaration["entries"];
}

function saloonPlan(
  id: string,
  { building, level, opening, place, entries = [] }: ISaloonOptions,
): IAutoMovieEnvironmentDeclaration {
  const room = (name: string, x: number) =>
    ({ id: name, outline: { type: "rectangle", x, z: 0, width: 4, depth: 4 } }) as const;
  return {
    type: "environment",
    id,
    entries: [
      {
        type: "place",
        id: "wing",
        ...(place && { place }),
        content: {
          type: "building",
          wallThickness: 0.2,
          slabThickness: 0.1,
          finish: { color: "#ffffff" },
          levels: [
            {
              id: "ground",
              height: 2.8,
              rooms: [room("hall", 0), room("bar", 4)],
              openings: [
                {
                  id: "saloon",
                  kind: "door",
                  wall: { from: "hall", to: "bar" },
                  fill: { type: "void", width: 0.9, height: 2 },
                  ...opening,
                },
              ],
              ...level,
            },
          ],
          ...building,
        },
      },
      ...entries,
    ],
  };
}

function saloonOpening(): IAutoMoviePartOpening {
  return {
    path: ["wing", "ground", "saloon"],
    use: { part: saloon() },
    mount: "mount",
    cut: [
      [-0.45, 0],
      [0.45, 0],
      [0.45, 2],
      [-0.45, 2],
    ],
    passage: "way",
    controls: ["left", "right"],
  };
}

function saloon(): IAutoMoviePartAssembly {
  const swing = (side: string) =>
    ({
      type: "hinge",
      from: { use: "install", name: side + "Hinge" },
      to: { use: side + "Leaf", name: "hinge" },
      range: [-90, 90],
      home: 0,
    }) as const;
  return {
    type: "assembly",
    base: "install",
    uses: {
      install: {
        part: {
          type: "frame",
          ports: {
            mount: port(0, 0),
            leftHinge: port(-0.45, 1),
            rightHinge: port(0.45, 1),
          },
          sites: {
            way: {
              frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] },
              surface: { type: "rectangle", width: 0.9, depth: 0.04 },
              width: 0.9,
              height: 1.2,
            },
          },
        },
      },
      leftLeaf: { part: leaf(-0.225) },
      rightLeaf: { part: leaf(0.225) },
    },
    joins: { leftSwing: swing("left"), rightSwing: swing("right") },
    ports: {
      mount: { use: "install", name: "mount" },
      leftTip: { use: "leftLeaf", name: "tip" },
    },
    sites: { way: { use: "install", name: "way" } },
    controls: { left: { joint: "leftSwing" }, right: { joint: "rightSwing" } },
  };
}

function leaf(hinge: number): IAutoMoviePartLeaf {
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.45, height: 1.2, depth: 0.04 },
      material: "wood",
      weight: { type: "density", kgPerM3: 600 },
    },
    ports: { hinge: port(hinge, 0), tip: port(-hinge, 0) },
  };
}

function crate(): IAutoMoviePartLeaf {
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      material: "wood",
      weight: { type: "measured", kg: 2 },
    },
    ports: { base: port(0, 0) },
  };
}

function port(x: number, y: number): IAutoMoviePartPort {
  return { frame: { xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" };
}
