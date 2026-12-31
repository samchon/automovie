import type {
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartOpening,
  IAutoMoviePartPort,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

/** Path of the opening within one plan. */
export const SALOON = ["wing", "ground", "saloon"] as const;

/**
 * Two copies of one plan, 12 m apart along `+X`, as `r0` and `r1`.
 *
 * A plan has two rooms of 4 m by 4 m with a wall of 0.2 m between them at `x = 4`. In the middle
 * of the wall, at `z = 2`, is a hole of 0.9 m by 2 m, which the model `saloon` fills. The wall sees
 * its `+X` along `-Z` of the plan.
 */
export function saloonRooms({ places = [], use, ...fills }: ISaloonRooms = {}): IAutoMoviePartSpace {
  const room = (id: string, x: number) =>
    ({ id, outline: { type: "rectangle", x, z: 0, width: 4, depth: 4 } }) as const;
  const plan: IAutoMoviePartSpace = {
    type: "space",
    id: "plan",
    layout: {
      type: "environment",
      id: "plan",
      entries: [
        {
          type: "place",
          id: "wing",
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
                  },
                ],
              },
            ],
          },
        },
      ],
    },
    places,
    openings: [
      {
        path: SALOON,
        use: { part: { type: "reference", target: "part-model", id: "saloon" }, ...use },
        mount: "mount",
        cut: [
          [-0.45, 0],
          [0.45, 0],
          [0.45, 2],
          [-0.45, 2],
        ],
        passage: "way",
        controls: ["left", "right"],
        ...fills,
      },
    ],
  };
  return {
    type: "space",
    id: "street",
    places: [],
    children: [0, 1].map((i) => ({
      name: `r${i}`,
      frame: { xyz: [12 * i, 0, 0], xyzw: [0, 0, 0, 1] },
      space: plan,
    })),
  };
}

interface ISaloonRooms extends Partial<Omit<IAutoMoviePartOpening, "use">> {
  readonly places?: IAutoMoviePartSpace["places"];
  readonly use?: Partial<IAutoMoviePartUse>;
}

/** Two leaves of 0.45 m by 1.2 m by 40 mm, 0.4 m above the floor, that swing at the jambs. */
export function saloonModel(): IAutoMoviePartModel {
  const swing = (side: string) =>
    ({
      type: "hinge",
      from: { use: "install", name: side + "Hinge" },
      to: { use: side + "Leaf", name: "hinge" },
      range: [-90, 90],
      home: 0,
    }) as const;
  const leaf = (hinge: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.45, height: 1.2, depth: 0.04 },
      material: "wood",
      weight: { type: "density", kgPerM3: 600 },
    },
    ports: { hinge: port(hinge, 0, 0), tip: port(-hinge, 0, 0) },
  });
  return {
    type: "part-model",
    id: "saloon",
    root: {
      part: {
        type: "assembly",
        base: "install",
        uses: {
          install: {
            part: {
              type: "frame",
              ports: {
                mount: port(0, 0, 0),
                leftHinge: port(-0.45, 1, 0),
                rightHinge: port(0.45, 1, 0),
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
          rightTip: { use: "rightLeaf", name: "tip" },
        },
        sites: { way: { use: "install", name: "way" } },
        controls: { left: { joint: "leftSwing" }, right: { joint: "rightSwing" } },
      },
    },
  };
}

/** A cube with ports at its middle and on its side toward `-Z`. */
export function cubeModel(id: string, size: number): IAutoMoviePartModel {
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: size, height: size, depth: size },
          material: "wood",
          color: "#8a7a68",
          roughness: 0.5,
          weight: { type: "measured", kg: 2 },
        },
        ports: { middle: port(0, 0, 0), side: port(0, 0, -size / 2), back: port(0, 0, size / 2) },
      },
    },
  };
}

function port(x: number, y: number, z: number): IAutoMoviePartPort {
  return { frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] }, accepts: "both" };
}
