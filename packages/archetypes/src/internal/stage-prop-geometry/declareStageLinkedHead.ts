import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IStageWeaponHead } from "./IStageWeaponHead";

const dim = quantity<AutoMovieArchetypeStageWeaponProp.Dimension>;

/**
 * A ball on two links. The lower swings up to half a turn about the shaft's top,
 * its axis out of the silhouette along `+Z`; the upper turns on the lower about
 * an axis square to the first, so the ball leaves the silhouette's plane.
 */
export function declareStageLinkedHead(
  colors: Readonly<Record<AutoMovieArchetypeStageWeaponProp.Colored, string>>,
): IStageWeaponHead {
  const height = dim("height");
  const radius = scaled(0.5, dim("linkDiameter"));
  const pivot = { part: "shaft", align: { y: "max" } } as const;
  /** Halfway from the shaft to the ball. */
  const middle = scaled(
    0.5,
    sum(dim("shaftLength"), difference(height, dim("headWidth"))),
  );
  const knuckle = { part: null, offset: { y: middle } } as const;
  return {
    parts: [
      {
        id: "connector",
        color: colors.links,
        shape: { type: "strut", radius, from: pivot, to: knuckle },
      },
      {
        id: "connectorEnd",
        color: colors.links,
        shape: {
          type: "strut",
          radius,
          from: knuckle,
          to: { part: "ornament" },
        },
      },
      {
        id: "ornament",
        color: colors.head,
        shape: { type: "sphere", radius: scaled(0.5, dim("headWidth")) },
      },
    ],
    // The lower link ends in the ball's middle, and the two links meet at the knuckle.
    fits: [
      { parts: ["connector", "connectorEnd"], depth: radius },
      { parts: ["connectorEnd", "ornament"], depth: scaled(0.5, dim("headWidth")) },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "ornament", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "link",
        kind: "hinge",
        at: { ...pivot, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel: 180,
        carries: ["connector"],
      },
      {
        id: "link-end",
        kind: "hinge",
        at: {
          part: "connector",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 90,
        reverse: 90,
        carries: ["connectorEnd", "ornament"],
      },
    ],
    sites: [
      {
        id: "end",
        at: { part: "ornament", align: { y: "max" } },
      },
    ],
  };
}
