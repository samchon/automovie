import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeSaloonDoor } from "../../../templates/architecture/AutoMovieArchetypeSaloonDoor";
import { SALOON_DOOR_CONSTANTS } from "./SALOON_DOOR_CONSTANTS";

const {
  SALOON_DOOR_BANDS,
  SALOON_DOOR_BUILD,
  SALOON_DOOR_COLOR,
  SALOON_DOOR_OPENINGS,
  SALOON_DOOR_UNITS,
} = SALOON_DOOR_CONSTANTS;

type Dimension = AutoMovieArchetypeSaloonDoor.Dimension | "clearances";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const LEAF_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Pure two-layer declaration of paired double-acting swinging saloon door leaves. */
export function declareSaloonDoorPart(
  params: AutoMovieArchetypeSaloonDoor.IPartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeSaloonDoor.IBuild = {
    ...SALOON_DOOR_BUILD,
    ...params.build,
    spring: {
      ...SALOON_DOOR_BUILD.spring,
      ...params.build?.spring,
    },
  };
  const color: string = params.color ?? SALOON_DOOR_COLOR;
  const specimen = params.sizes === "specimen";
  const openingDefault: number = SALOON_DOOR_OPENINGS[params.size ?? "32in"].figures.opening;

  const stated: Readonly<Partial<Record<Dimension, M>>> = {
    opening: params.opening ?? (specimen ? undefined : openingDefault),
    height: params.height,
    thickness: params.thickness,
    gap: params.gap ?? (specimen ? undefined : 0.4572),
    mass: params.mass ?? (specimen ? undefined : 8),
  };
  const bindings: Record<string, M> = {};
  for (const [k, v] of Object.entries(stated)) {
    if (v !== undefined) bindings[k] = v;
  }

  const opening: M = { dimension: "opening" };
  const height: M = { dimension: "height" };
  const thickness: M = { dimension: "thickness" };
  const gap: M = { dimension: "gap" };
  const mass: M = { dimension: "mass" };

  const halfOpening: M = mul([0.5, opening]);
  const halfLeaf: M = diff(halfOpening, sum([build.jamb, mul([0.5, build.meeting])]));
  const halfHeight: M = mul([0.5, height]);
  const halfThick: M = mul([0.5, thickness]);
  const leafY: M = sum([gap, halfHeight]);
  const leafCenterX: M = diff(diff(halfOpening, build.jamb), mul([0.5, halfLeaf]));
  const hingeX: M = diff(diff(halfOpening, build.jamb), halfThick);
  const swingRange: readonly [M, M] = [mul([-1, build.swing]), build.swing];

  const leftHinge = place([hingeX, leafY, 0], [0, 1, 0], [-1, 0, 0]);
  const rightHinge = place([mul([-1, hingeX]), leafY, 0], [0, -1, 0], [1, 0, 0]);
  const passageSite = AutoMovieArchetypeContact.opening({
    width: opening,
    height: sum([gap, height]),
    depth: thickness,
    frame: place([0, 0, 0]),
  });
  const leftPush = AutoMovieArchetypeContact.pad({
    width: halfLeaf,
    depth: height,
    frame: place([leafCenterX, leafY, halfThick], [0, 0, 1], [1, 0, 0]),
  });
  const rightPush = AutoMovieArchetypeContact.pad({
    width: halfLeaf,
    depth: height,
    frame: place([mul([-1, leafCenterX]), leafY, halfThick], [0, 0, 1], [1, 0, 0]),
  });

  const makeLeaf = (): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: halfLeaf, height, depth: thickness },
        material: "wood",
        color,
        roughness: 0.7,
        weight: { type: "allocated", share: 1 },
      },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      drawing: LEAF_DRAWING,
    });

  const inner = AutoMovieArchetypePart.assemble({
    base: "install",
    totalKg: mass,
    uses: {
      install: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            mount: { frame: place([0, 0, 0]), accepts: "base" },
            passage: { frame: passageSite.frame, accepts: "support" },
            leftLeafMount: { frame: leftHinge, accepts: "support" },
            rightLeafMount: { frame: rightHinge, accepts: "support" },
          },
          { passage: passageSite },
        ),
      ),
      leftLeaf: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: { frame: leftHinge, accepts: "base" },
            "solid/leaf": { frame: place([leafCenterX, leafY, 0]), accepts: "support" },
            leftPush: { frame: leftPush.frame, accepts: "support" },
          },
          { leftPush },
        ),
      ),
      rightLeaf: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: { frame: rightHinge, accepts: "base" },
            "solid/leaf": { frame: place([mul([-1, leafCenterX]), leafY, 0]), accepts: "support" },
            rightPush: { frame: rightPush.frame, accepts: "support" },
          },
          { rightPush },
        ),
      ),
      "leftLeaf/leaf": AutoMovieArchetypePart.use(makeLeaf()),
      "rightLeaf/leaf": AutoMovieArchetypePart.use(makeLeaf()),
    },
    joins: {
      "leftLeaf/leaf": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("leftLeaf", "solid/leaf"), AutoMovieArchetypePart.ref("leftLeaf/leaf", "origin")),
      "rightLeaf/leaf": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rightLeaf", "solid/leaf"), AutoMovieArchetypePart.ref("rightLeaf/leaf", "origin")),
      leftLeaf: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("install", "leftLeafMount"), AutoMovieArchetypePart.ref("leftLeaf", "root"), swingRange),
      rightLeaf: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("install", "rightLeafMount"), AutoMovieArchetypePart.ref("rightLeaf", "root"), swingRange),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("install", "base"),
      mount: AutoMovieArchetypePart.ref("install", "mount"),
      passage: AutoMovieArchetypePart.ref("install", "passage"),
      leftPush: AutoMovieArchetypePart.ref("leftLeaf", "leftPush"),
      rightPush: AutoMovieArchetypePart.ref("rightLeaf", "rightPush"),
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("install", "passage"),
      leftPush: AutoMovieArchetypePart.ref("leftLeaf", "leftPush"),
      rightPush: AutoMovieArchetypePart.ref("rightLeaf", "rightPush"),
    },
    controls: {
      leftLeaf: { joint: "leftLeaf" },
      rightLeaf: { joint: "rightLeaf" },
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [
            ["leftLeaf", "rightLeaf"],
            ["leftPush", "rightPush"],
          ],
        }),
      ],
      coordinates: [
        { coordinate: { of: "leftLeaf" }, ...build.spring },
        { coordinate: { of: "rightLeaf" }, ...build.spring },
      ],
      loose: [
        {
          type: "joints",
          id: "leaves",
          joints: ["leftLeaf", "rightLeaf"],
        },
      ],
    },
  });

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(inner, {
        draw: {
          family: "saloonDoor",
          units: { ...SALOON_DOOR_UNITS, clearances: "m" },
          laws: {
            clearances: {
              operator: "+",
              left: { operator: "*", left: 2, right: build.jamb },
              right: build.meeting,
            },
          },
          ...(specimen ? {} : { bands: SALOON_DOOR_BANDS }),
          limits: {
            opening: {
              minimum: "clearances",
              maximum: null,
              open: "minimum",
              unit: "m",
              source: "The saloon opening must exceed the jamb and meeting clearances.",
            },
            gap: {
              minimum: 0,
              maximum: null,
              unit: "m",
              source: "A nonnegative clearance from floor to saloon leaves.",
            },
            mass: {
              minimum: 0,
              maximum: null,
              open: "minimum",
              unit: "kg",
              source: "A positive mass of the paired saloon door leaves.",
            },
          },
          unseeded: "midpoint",
        },
        bindings,
      }),
    },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("drawn", "base"),
      mount: AutoMovieArchetypePart.ref("drawn", "mount"),
      passage: AutoMovieArchetypePart.ref("drawn", "passage"),
      leftPush: AutoMovieArchetypePart.ref("drawn", "leftPush"),
      rightPush: AutoMovieArchetypePart.ref("drawn", "rightPush"),
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("drawn", "passage"),
      leftPush: AutoMovieArchetypePart.ref("drawn", "leftPush"),
      rightPush: AutoMovieArchetypePart.ref("drawn", "rightPush"),
    },
    controls: {
      leftLeaf: AutoMovieArchetypePart.ref("drawn", "leftLeaf"),
      rightLeaf: AutoMovieArchetypePart.ref("drawn", "rightLeaf"),
    },
  });
}
