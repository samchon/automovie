import type {
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { geared } from "../rig-ties/geared";
import { BED_CORNERS } from "./BED_CORNERS";
import type { IBedInputs } from "./IBedInputs";
import type { ICareUndercarriage } from "./ICareUndercarriage";
import type { IDeclareCareUndercarriageProps } from "./IDeclareCareUndercarriageProps";

type Dimension = IBedInputs.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The two columns and the end each stands toward. */
const COLUMNS = [
  ["head", -1],
  ["foot", 1],
] as const;

/**
 * Four swivel casters under a chassis whose two columns raise the litter. A
 * column's outer stage is fixed, its middle one goes half the way and its inner
 * one the whole way with the litter. The brake holds each caster at the turn and the
 * roll that it has.
 */
export function declareCareUndercarriage(
  props: IDeclareCareUndercarriageProps,
): ICareUndercarriage {
  const { build, colors, track, under, carries } = props;
  const litter = quantity<Dimension>("litter");
  const radius: Value = scaled<Dimension>(0.5, build.caster);
  const underside: Value = sum<Dimension>(build.caster, build.casterRoom);
  const mountHeight: Value = scaled<Dimension>(build.casterMount, build.casterRoom);
  const mount: Value = difference(underside, mountHeight);
  const arm: Value = sum<Dimension>(scaled<Dimension>(0.5, build.casterWidth), build.casterArm);
  const plate: Value = sum(arm, build.casterArm);
  // A wheel trails outward at rest and ends where the frame does.
  const axle: Value = difference(
    scaled(0.5, quantity<Dimension>("overallLength")),
    radius,
  );
  const pivot: Value = difference(axle, build.casterTrail);
  const place: Value = scaled(
    build.columnPlace,
    quantity<Dimension>("overallLength"),
  );
  const raised: Value = difference(litter, build.lowest);
  const stage: Value = difference<Dimension>(difference<Dimension>(build.lowest, under), build.columnFloor);
  const stages = [
    { id: "outer", lift: 0 },
    { id: "middle", lift: 0.5 },
    { id: "inner", lift: 1 },
  ].map(({ id, lift }, k) => {
    const outer: Value = difference<Dimension>(
      build.column, scaled(k, sum<Dimension>(build.columnWall, build.columnPlay)),
    );
    return { id, lift, outer, inner: k === 2 ? 0 : difference(outer, build.columnWall) };
  });
  const half: Value = sum(track, scaled<Dimension>(0.5, build.casterWidth));
  const end: Value = sum(pivot, plate);
  return {
    parts: [
      ...BED_CORNERS.flatMap((
        [k, sx, , sz],
      ): Node<IAutoMovieModelElement>[] => {
        const side: Value = sum(scaled(sx, track), scaled(scaled<never>(-1, sx), arm));
        return [
          {
            id: `caster-${k}`,
            shape: {
              type: "strut",
              radius,
              from: {
                part: null,
                offset: {
                  x: sum(scaled(sx, track), scaled<Dimension>(-0.5, build.casterWidth)),
                  y: radius,
                  z: scaled(sz, axle),
                },
              },
              to: {
                part: null,
                offset: {
                  x: sum(scaled(sx, track), scaled<Dimension>(0.5, build.casterWidth)),
                  y: radius,
                  z: scaled(sz, axle),
                },
              },
            },
            color: colors.tyre,
            surface: "rubber",
          },
          {
            id: `mount-${k}`,
            shape: {
              type: "cylinder",
              radius: plate,
              height: mountHeight,
            },
            color: colors.frame,
          },
          {
            id: `fork-${k}`,
            shape: {
              type: "strut",
              radius: build.casterArm,
              from: {
                part: null,
                offset: { x: side, y: mount, z: scaled(sz, pivot) },
              },
              to: {
                part: null,
                offset: { x: side, y: radius, z: scaled(sz, axle) },
              },
            },
            color: colors.frame,
          },
        ];
      }),
      {
        id: "chassis",
        shape: {
          type: "extrusion",
          outer: ring(half, end, 0),
          holes: COLUMNS.map(([, sz]) =>
            ring(build.column, build.column, scaled(sz, place)),
          ),
          depth: build.chassis,
        },
        color: colors.frame,
      },
      ...COLUMNS.flatMap(([at]) =>
        stages.map(
          ({ id, outer, inner }): Node<IAutoMovieModelElement> => ({
            id: `column-${id}-${at}`,
            shape: {
              type: "tube",
              stations: [0, stage].map((y) => ({ y, outer, inner })),
            },
            color: colors.frame,
          }),
        ),
      ),
    ],
    fits: BED_CORNERS.map(([k]) => ({ parts: [`mount-${k}`, `fork-${k}`], depth: build.casterArm })),
    connections: [
      ...BED_CORNERS.map(
        ([k, sx, , sz]): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: {
              x: scaled(sx, track),
              y: underside,
              z: scaled(sz, pivot),
            },
          },
          child: { part: `mount-${k}`, align: { y: "max" } },
        }),
      ),
      {
        // The outline lies in the floor's plane, its depth downward.
        parent: { part: null, offset: { y: underside }, turn: { x: 90 } },
        child: { part: "chassis", align: { z: "max" } },
      },
      ...COLUMNS.flatMap(([at, sz]) =>
        stages.map(
          ({ id, lift }): Node<IAutoMovieModelConnection> => ({
            parent: {
              part: null,
              offset: {
                y: sum(build.columnFloor, scaled(lift, raised)),
                z: scaled(sz, place),
              },
            },
            child: { part: `column-${id}-${at}`, align: { y: "min" } },
          }),
        ),
      ),
    ],
    joints: [
      {
        id: "lift",
        kind: "slider",
        at: { part: null, facing: UP },
        travel: difference(build.highest, litter),
        reverse: raised,
        carries: [
          ...COLUMNS.map(([at]) => `column-inner-${at}`),
          ...carries,
        ],
        rides: null,
      },
      {
        id: "liftStage",
        kind: "slider",
        at: { part: null, facing: UP },
        carries: COLUMNS.map(([at]) => `column-middle-${at}`),
        rides: null,
      },
      ...BED_CORNERS.flatMap(
        ([k, sx, , sz]): Node<
          IAutoMovieModelJoint<IBedInputs.CareJoint>
        >[] => [
          {
            id: `caster${k}Swivel`,
            kind: "hinge",
            endless: true,
            at: {
              part: `mount-${k}`,
              align: { y: "max" },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: sz },
              },
            },

            carries: [`mount-${k}`, `fork-${k}`],
            rides: null,
          },
          {
            id: `caster${k}Roll`,
            kind: "hinge",
            endless: true,
            at: {
              part: null,
              offset: {
                x: scaled(sx, track),
                y: radius,
                z: scaled(sz, axle),
              },
              facing: {
                out: { x: 1, y: 0, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            rollingRadius: radius,
            carries: [`caster-${k}`],
            rides: `caster${k}Swivel`,
          },
        ],
      ),
    ],
    channels: [
      { id: "brake", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    ],
    couplings: [
      geared<Dimension>("liftStage", "lift", 0.5),
      ...BED_CORNERS.flatMap(([k]): Node<IAutoMovieModelCoupling>[] =>
        (["Swivel", "Roll"] as const).map((way) => ({
          type: "latch",
          id: `caster${k}${way}Brake`,
          locked: { of: `caster${k}${way}` },
          by: { of: "brake" },
          free: { least: 0, most: 0 },
        })),
      ),
    ],
  };
}

/** A slide straight up. */
const UP = {
  out: { x: 0, y: 0, z: 1 },
  along: { x: 0, y: 1, z: 0 },
} as const;

/** A rectangle about the place `z` along the bed. */
function ring(
  x: Value,
  length: Value,
  z: Value,
): Node<IAutoMovieModelOutlinePoint>[] {
  return (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).map(([sx, sz]) => ({
    x: scaled(sx, x),
    y: sum(z, scaled(sz, length)),
  }));
}
