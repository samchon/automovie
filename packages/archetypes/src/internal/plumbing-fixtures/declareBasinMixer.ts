import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { SanitaryDimension } from "./SanitaryDimension";
import type { AutoMovieArchetypeWashbasin } from "../../models/architecture/interior/AutoMovieArchetypeWashbasin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { streamOf } from "../vessel-contents/streamOf";

type Dimension = SanitaryDimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/**
 * The mixer on the deck behind a bowl: its body, spout and lever, the lever's turn
 * and lift, the mouth, and the water where its author states one.
 *
 * @param part The part whose top is the deck, centred on X, its back at `z-min`.
 * @param colors The colors of the mixer and its lever.
 * @param stream The water that leaves the spout; none when absent.
 */
export function declareBasinMixer(
  part: string,
  colors: Readonly<Record<"fittings" | "lever", string>>,
  stream: AutoMovieArchetypeWashbasin.IStream | undefined,
): {
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
  fits: readonly Node<IAutoMovieModelFit>[];
  joints: readonly Node<IAutoMovieModelJoint<"tap" | "lift">>[];
  sites: readonly Node<IAutoMovieModelSite<"mouth">>[];
  pours: Pick<IAutoMovieModelDeclaration<never, Dimension>, "outputs" | "rig">;
} {
  const tapHeight = quantity<Dimension>("tapHeight");
  const tapOutlet = quantity<Dimension>("tapOutlet");
  const mixerRadius = scaled(0.5, quantity<Dimension>("tapDiameter"));
  const spoutRadius = scaled(0.5, quantity<Dimension>("spoutDiameter"));
  const turn = quantity<Dimension>("leverTurn");
  const deck = quantity<Dimension>("deck");
  const mouth = sum(deck, quantity<Dimension>("tapReach"));
  const spoutAxis = sum(tapOutlet, spoutRadius);
  const back = difference(deck, mixerRadius);
  const mixer = (
    y: Value,
    z: Value,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part,
    align: { y: "max", z: "min" },
    offset: { y, z },
  });
  const water =
    stream === undefined
      ? null
      : streamOf<Dimension>({
          ...stream,
          id: "water",
          at: { ...mixer(tapOutlet, mouth), turn: { x: 180 } },
        });
  return {
    parts: [
      {
        id: "tap-body",
        shape: {
          type: "strut",
          radius: mixerRadius,
          from: mixer(0, deck),
          to: mixer(tapHeight, deck),
        },
        color: colors.fittings,
      },
      {
        id: "tap-spout",
        shape: {
          type: "strut",
          radius: spoutRadius,
          // Out of the round body's axis, so the two join all round the spout.
          from: mixer(spoutAxis, deck),
          to: mixer(spoutAxis, mouth),
        },
        color: colors.fittings,
      },
      {
        id: "tap-lever",
        shape: {
          type: "box",
          width: quantity<Dimension>("leverWidth"),
          height: quantity<Dimension>("leverHeight"),
          depth: quantity<Dimension>("leverDepth"),
        },
        color: colors.lever,
      },
      ...(water?.parts ?? []),
    ],
    connections: [
      {
        // Forward from the mixer's back edge, where it lifts.
        parent: mixer(tapHeight, back),
        child: { part: "tap-lever", align: { y: "min", z: "min" } },
      },
      ...(water?.connections ?? []),
    ],
    // The spout starts on the round body's axis.
    fits: [{ parts: ["tap-body", "tap-spout"], depth: mixerRadius }],
    joints: [
      {
        id: "tap",
        kind: "hinge",
        label: "knob",
        at: mixer(tapHeight, deck),
        carries: [],
        travel: turn,
        reverse: turn,
      },
      {
        id: "lift",
        kind: "hinge",
        at: {
          ...mixer(tapHeight, back),
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["tap-lever"],
        rides: "tap",
        travel: quantity<Dimension>("leverLift"),
      },
    ],
    sites: [
      {
        id: "mouth",
        at: {
          ...mixer(tapOutlet, mouth),
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    pours: water === null ? {} : { outputs: water.outputs, rig: { channels: water.channels } },
  };
}
