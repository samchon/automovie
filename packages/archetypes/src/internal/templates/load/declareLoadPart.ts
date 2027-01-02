import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeLoad } from "../../../templates/furniture/AutoMovieArchetypeLoad";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const CRATE_REF = { length: 0.6, depth: 0.4, height: 0.28, mass: 2.5 } as const;
const SACK_REF = { length: 0.413, depth: 0.41, height: 0.15, mass: 25 } as const;

/** Declare an open crate with a hole through each end, or a filled sack taken by its ends. */
export function declareLoadPart(params: AutoMovieArchetypeLoad.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "crate", build: own, edge = 0.04, sag, color, load = 0, mass, squeeze, drawings, ...stated } = params;
  const crate: boolean = kind === "crate";
  const ref = crate ? CRATE_REF : SACK_REF;
  const length: Measure = stated.length ?? ref.length;
  const height: Measure = stated.height ?? ref.height;
  const depth: Measure = stated.depth ?? ref.depth;
  const wall: number = own?.wall ?? 0.012;
  const hole = own?.hole ?? { width: 0.12, height: 0.035, drop: 0.03 };
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const negZ: Measure = AutoMovieArchetypeMeasure.product([-1, z]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addBlock = (
    key: string,
    material: AutoMovieArchetypeMatter.Kind,
    low: Point,
    high: Point,
    share: number,
    yields?: IAutoMoviePartLeaf["yields"],
  ): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed(material),
        ...(color === undefined ? {} : { color }),
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
      ...(yields === undefined ? {} : { yields }),
    }));
    const mount = `solid-${key}`;
    bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  if (crate) {
    const westIn = AutoMovieArchetypeMeasure.sum([negX, wall]);
    const eastIn = AutoMovieArchetypeMeasure.difference(x, wall);
    addBlock("back", "pine", [westIn, 0, negZ], [eastIn, height, AutoMovieArchetypeMeasure.sum([negZ, wall])], 6);
    addBlock("front", "pine", [westIn, 0, AutoMovieArchetypeMeasure.difference(z, wall)], [eastIn, height, z], 6);
    addBlock("bottom", "pine", [westIn, 0, AutoMovieArchetypeMeasure.sum([negZ, wall])], [eastIn, wall, AutoMovieArchetypeMeasure.difference(z, wall)], 6);
    const lip = AutoMovieArchetypeMeasure.difference(height, hole.drop);
    const sill = AutoMovieArchetypeMeasure.difference(lip, hole.height);
    const half: Measure = AutoMovieArchetypeMeasure.product([0.5, hole.width]);
    const negHalf: Measure = AutoMovieArchetypeMeasure.product([-0.5, hole.width]);
    for (const [side, lowX, highX] of [["Left", eastIn, x], ["Right", negX, westIn]] as const) {
      addBlock(`end${side}Sill`, "pine", [lowX, 0, negZ], [highX, sill, z], 3);
      addBlock(`end${side}Lip`, "pine", [lowX, lip, negZ], [highX, height, z], 0.4);
      addBlock(`end${side}Fore`, "pine", [lowX, sill, half], [highX, lip, z], 0.2);
      addBlock(`end${side}Rear`, "pine", [lowX, sill, negZ], [highX, lip, negHalf], 0.2);
    }
  } else {
    const inner = AutoMovieArchetypeMeasure.difference(x, edge);
    const negInner = AutoMovieArchetypeMeasure.product([-1, inner]);
    const crown = AutoMovieArchetypeMeasure.difference(height, edge);
    addBlock("belly", "polypropylene", [negInner, 0, negZ], [inner, height, z], 16, squeeze);
    addBlock("sideLeft", "polypropylene", [inner, edge, negZ], [x, crown, z], 1);
    addBlock("sideRight", "polypropylene", [negX, edge, negZ], [negInner, crown, z], 1);
    const edgeDrawing = drawings?.["body-edge"];
    uses["body-edge"] = AutoMovieArchetypePart.repeat(
      AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...AutoMovieArchetypeMatter.weighed("polypropylene"),
          ...(color === undefined ? {} : { color }),
          shape: { type: "tube", stations: [{ y: 0, outer: edge, inner: 0 }, { y: depth, outer: edge, inner: 0 }] },
          weight: { type: "allocated", share: 0.5 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(edgeDrawing === undefined ? {} : { drawing: edgeDrawing }),
      })),
      [{ key: "lowerLeft" }, { key: "lowerRight" }, { key: "upperLeft" }, { key: "upperRight" }],
    );
    for (const [copy, px, py] of [
      ["lowerLeft", inner, edge],
      ["lowerRight", negInner, edge],
      ["upperLeft", inner, crown],
      ["upperRight", negInner, crown],
    ] as const) {
      const mount = `solid-edge-${copy}`;
      bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([px, py, negZ], [0, 0, 1], [1, 0, 0]), "support");
      joins[`body-edge-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref("body-edge", "origin", copy));
    }
  }

  const grip = (sign: 1 | -1): Site =>
    crate
      ? AutoMovieArchetypeContact.ledge({
          frame: AutoMovieArchetypeLocalFrame.facing(
            [AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.difference(x, AutoMovieArchetypeMeasure.product([0.5, wall]))]), AutoMovieArchetypeMeasure.difference(height, hole.drop), 0],
            [sign, 0, 0],
            [0, 0, 1],
          ),
          length: hole.width,
          thickness: wall,
        })
      : AutoMovieArchetypeContact.ledge({
          frame: AutoMovieArchetypeLocalFrame.facing(
            [AutoMovieArchetypeMeasure.product([sign, x]), AutoMovieArchetypeMeasure.product([0.5, height]), 0],
            [sign, 0, 0],
            [0, 0, 1],
          ),
          length: depth,
          thickness: height,
        });

  for (const [key, site] of [
    ["leftGrip", grip(1)],
    ["rightGrip", grip(-1)],
    ["top", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]), width: length, depth })],
  ] as const) {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const refPort = AutoMovieArchetypePart.ref("body", key);
    ports[key] = refPort;
    sites[key] = refPort;
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  const payloadLow: Point = [AutoMovieArchetypeMeasure.sum([negX, wall]), wall, AutoMovieArchetypeMeasure.sum([negZ, wall])];
  const payloadHigh: Point = [
    AutoMovieArchetypeMeasure.difference(x, wall),
    AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.sum([hole.drop, hole.height])),
    AutoMovieArchetypeMeasure.difference(z, wall),
  ];
  const hasSag = !crate && sag !== undefined;
  return AutoMovieArchetypePart.assemble({
    draw: AutoMovieArchetypeDraw.draw({
      family: "load",
      units: { load: "kg" },
      fixed: { load },
      constraints: [
        AutoMovieArchetypeDraw.constraint({
          terms: { load: 1 },
          minimum: 0,
          ...(crate ? {} : { maximum: 0 }),
          reason: crate
            ? "Crate contents mass must not be negative."
            : "A filled sack carries its contents in mass.",
        }),
      ],
    }),
    base: "body",
    uses,
    joins,
    ports,
    sites,
    ...(hasSag
      ? {
          controls: { sackSag: { channel: "sackSag" } },
          bends: [
            {
              form: "free" as const,
              part: "body-belly",
              bend: {
                id: "sackSagBend",
                length,
                about: { x: 0, y: 0, z: -1 },
                sag,
                longest: AutoMovieArchetypeMeasure.product([0.125, length]),
                halvings: 3,
                held: "first" as const,
                form: [
                  { at: 0, bend: 0 },
                  { at: 0.5, bend: 1 },
                  { at: 1, bend: 0 },
                ],
                by: { coordinate: { of: "sackSag" }, full: sag },
              },
            },
          ],
        }
      : {}),
    rig: {
      ...(hasSag
        ? {
            channels: [{ id: "sackSag", unit: "m" as const, range: { least: 0, most: sag }, rest: 0 }],
          }
        : {}),
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftGrip", "rightGrip"]] })],
    },
    ...(crate ? {
      groups: [{
        index: "payload",
        enabled: AutoMovieArchetypeMeasure.gt(load, 0),
        count: { name: "payload", value: 1, least: 1, reason: "The weighed contents occupy one cavity." },
        atFirst: {
          uses: {
            "body-contents": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
              element: {
                ...AutoMovieArchetypeMatter.weighed("pine"),
                shape: {
                  type: "box",
                  width: AutoMovieArchetypeMeasure.difference(payloadHigh[0], payloadLow[0]),
                  height: AutoMovieArchetypeMeasure.difference(payloadHigh[1], payloadLow[1]),
                  depth: AutoMovieArchetypeMeasure.difference(payloadHigh[2], payloadLow[2]),
                },
                weight: { type: "measured", kg: load },
              },
              ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
            })),
          },
          childPorts: {
            body: {
              "solid-contents": AutoMovieArchetypeLocalFrame.port(
                AutoMovieArchetypeLocalFrame.quaternion([
                  AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([payloadLow[0], payloadHigh[0]])]),
                  AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([payloadLow[1], payloadHigh[1]])]),
                  AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([payloadLow[2], payloadHigh[2]])]),
                ], [0, 0, 0, 1]),
                "support",
              ),
            },
          },
          joins: {
            "body-contents": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-contents"), AutoMovieArchetypePart.ref("body-contents", "origin")),
          },
        },
      }],
    } : {}),
    totalKg: crate ? AutoMovieArchetypeMeasure.sum([mass ?? ref.mass, load]) : (mass ?? ref.mass),
  });
}
