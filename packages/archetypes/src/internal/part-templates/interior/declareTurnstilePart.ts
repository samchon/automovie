import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeTurnstile as Turnstile } from "../../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { ballSolid } from "../mechanism/ballSolid";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { catching } from "../mechanism/catching";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passageContact } from "../mechanism/passageContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Shared = Exclude<Turnstile.Shared, "mass">;

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** Declare a gate across a passage along `Z`, which a person enters from `-Z`. */
export function declareTurnstilePart(params: Turnstile.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "tripod" ? tripod(params) : flap(params);
}

/**
 * Three arms on a hub that leans out of the cabinet and down, half a right angle, so one of them
 * lies level across the passage while the other two hang.
 */
function tripod(params: Turnstile.ITripodPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, farCabinet = false, mass, drawings, ...stated } = params;
  const size = sized<Shared | Turnstile.Tripod>(Turnstile.REFERENCE.tripod, stated);
  const { passageWidth, armHeight, hubReach, armLength } = size;
  const cabinets = cabinetsOf(size, farCabinet ? ["left", "right"] : ["right"]);
  const radius: PartMeasure = times(0.5, size.hubDiameter);
  const bar: PartMeasure = times(0.5, size.armDiameter);
  const face: PartMeasure = times(-0.5, passageWidth);
  const head: PartPoint = [plus(face, hubReach), armHeight, 0];
  const reaching = (x: number, y: number, z: number): PartPoint => [
    plus(head[0], times(x, armLength)),
    plus(armHeight, times(y, armLength)),
    times(z, armLength),
  ];
  // A third of a turn and two thirds of one from the level arm about the leaning axis.
  const aside: number = Math.sqrt(3 / 8);
  const level: PartPoint = reaching(1, 0, 0);
  return declareMechanismPart({
    members: {
      body: cabinets,
      barrierArm: {
        joint: {
          type: "hinge",
          at: head,
          turn: tilted("z", -135),
          range: [0, 360],
        },
        solids: {
          // It starts inside the cabinet, so its leaning end leaves no gap.
          hub: barSolid(
            "stainlessSteel",
            [radius, 0],
            head,
            [minus(face, radius), plus(armHeight, hubReach, radius), 0],
            heft(3),
          ),
          head: ballSolid("stainlessSteel", radius, head, heft(1.5)),
          arm0: barSolid("stainlessSteel", [bar, 0], head, level, heft(1)),
          arm1: barSolid("stainlessSteel", [bar, 0], reaching(0.25, -0.75, aside), head, heft(1)),
          arm2: barSolid("stainlessSteel", [bar, 0], reaching(0.25, -0.75, -aside), head, heft(1)),
        },
        sites: {
          // From where the arm leaves the round head.
          armBar: gripContact(
            minus(armLength, radius),
            bar,
            [plus(head[0], times(0.5, plus(armLength, radius))), armHeight, 0],
            facing("+y"),
          ),
        },
      },
    },
    channels: [releasing("release")],
    couplings: [
      {
        // A person pushes the arms on and never back beyond the last one.
        type: "sum",
        id: "barrierArmPawl",
        terms: [{ coordinate: { of: "barrierArm" }, factor: 1 }],
        range: { least: 0, most: 360 },
        oneWay: { toward: "greater", pitch: 120 },
      },
      ...[0, 120, 240].map((angle) => {
        const caught = { least: angle, most: angle };
        return {
          type: "sum" as const,
          id: `barrierArmCatch${angle}`,
          terms: [{ coordinate: { of: "barrierArm" }, factor: 1 }],
          range: caught,
          while: [
            { coordinate: { of: "barrierArm" }, range: caught },
            { coordinate: { of: "release" }, range: { least: 0, most: 0 } },
          ],
        };
      }),
    ],
    totalKg: mass ?? Turnstile.REFERENCE.tripod.mass,
    drawings,
  });
}

/** Two leaves that meet across the passage, each on a post beside its cabinet. */
function flap(params: Turnstile.IFlapPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, build, mass, drawings, ...stated } = params;
  const { swing } = { ...Turnstile.BUILD, ...build };
  const size = sized<Shared | Turnstile.Flap>(Turnstile.REFERENCE.flap, stated);
  const { passageWidth, leafHeight, leafClearance: low, postDiameter, bearingHeight } = size;
  const radius: PartMeasure = times(0.5, postDiameter);
  const axis: PartMeasure = minus(times(0.5, passageWidth), radius);
  const high: PartMeasure = plus(low, leafHeight);
  const leaf: PartMeasure = minus(axis, times(0.5, size.leafGap));
  const cabinets = cabinetsOf(size, ["left", "right"], times(2, postDiameter));
  const bearings: Record<string, IPartSolid> = {};
  const leaves: Record<string, IPartMember> = {};
  for (const [side, sign] of SIDES) {
    const x: PartMeasure = times(sign, axis);
    const middle: PartMeasure = times(sign, minus(axis, times(0.5, leaf)));
    const height: PartMeasure = plus(low, times(0.5, leafHeight));
    for (const [end, y] of [
      ["Low", minus(low, times(0.5, bearingHeight))],
      ["High", plus(high, times(0.5, bearingHeight))],
    ] as const)
      bearings[`${side}Bearing${end}`] = boxSolid(
        "stainlessSteel",
        [postDiameter, bearingHeight, postDiameter],
        [x, y, 0],
        heft(0.3),
      );
    leaves[`${side}PaddleLeaf`] = {
      joint: {
        type: "hinge",
        at: [x, low, 0],
        // Both open away from the person who enters.
        turn: facing(sign === 1 ? "+y" : "-y", sign === 1 ? "-x" : "+x"),
        range: [0, swing],
      },
      solids: {
        post: tubeSolid("stainlessSteel", [radius, 0], leafHeight, [x, low, 0], heft(3)),
        pane: boxSolid(
          "glass",
          [leaf, leafHeight, size.leafThickness],
          [middle, height, 0],
          heft(5),
        ),
      },
      sites: {
        [`${side}LeafFace`]: padContact(
          [leaf, leafHeight],
          [middle, height, times(-0.5, size.leafThickness)],
          facing("-z"),
        ),
      },
    };
  }
  return declareMechanismPart({
    members: {
      body: { ...cabinets, solids: { ...cabinets.solids, ...bearings } },
      ...leaves,
    },
    channels: [releasing("release")],
    couplings: [catching("leftPaddleLeaf", "release"), catching("rightPaddleLeaf", "release")],
    pairs: [
      ["leftPaddleLeaf", "rightPaddleLeaf"],
      ["leftLeafFace", "rightLeafFace"],
    ],
    totalKg: mass ?? Turnstile.REFERENCE.flap.mass,
    drawings,
  });
}

/**
 * The cabinets beside the passage, each with round upper ends between a plinth and a glass lid,
 * and the card reader at the entrance of the right one.
 *
 * @param taken How much of the width of the passage the barrier takes when it is open.
 */
function cabinetsOf(
  size: Readonly<Record<Shared, PartMeasure>>,
  stands: readonly ("left" | "right")[],
  taken: PartMeasure = 0,
): Readonly<{
  solids: Readonly<Record<string, IPartSolid>>;
  sites: Readonly<Record<string, IPartContact>>;
}> {
  const { passageWidth, cabinetWidth, cabinetHeight, plinthHeight, endRadius } = size;
  const { cabinetRecess: recess, readerWidth, readerLength } = size;
  const half: PartMeasure = times(0.5, size.cabinetLength);
  const near: PartMeasure = times(0.5, passageWidth);
  const lid: PartMeasure = minus(cabinetHeight, size.lidThickness);
  const crown: PartMeasure = minus(lid, endRadius);
  const solids: Record<string, IPartSolid> = {};
  const span = (side: "left" | "right", inset: PartMeasure): [PartMeasure, PartMeasure] =>
    side === "left"
      ? [plus(near, inset), minus(plus(near, cabinetWidth), inset)]
      : [minus(inset, near, cabinetWidth), minus(times(-1, near), inset)];
  for (const side of stands) {
    const [west, east] = span(side, 0);
    const [from, to] = span(side, recess);
    solids[`${side}Plinth`] = blockSolid(
      "steel",
      [from, 0, minus(recess, half)],
      [to, plinthHeight, minus(half, recess)],
      heft(6),
    );
    solids[`${side}Cabinet`] = blockSolid(
      "stainlessSteel",
      [west, plinthHeight, times(-1, half)],
      [east, crown, half],
      heft(36),
    );
    solids[`${side}Crown`] = blockSolid(
      "stainlessSteel",
      [west, crown, minus(endRadius, half)],
      [east, lid, minus(half, endRadius)],
      heft(3),
    );
    // The axis of each round end lies across the passage.
    for (const [end, z, arc] of [
      ["Front", minus(half, endRadius), { from: 0, to: 90 }],
      ["Back", minus(endRadius, half), { from: 90, to: 180 }],
    ] as const)
      solids[`${side}${end}`] = {
        material: "stainlessSteel",
        at: [west, crown, z],
        turn: facing("+x", "+z"),
        shape: {
          type: "tube",
          arc,
          stations: [
            { y: 0, outer: endRadius, inner: 0 },
            { y: cabinetWidth, outer: endRadius, inner: 0 },
          ],
        },
        ...heft(0.5),
      };
    solids[`${side}Lid`] = blockSolid(
      "glass",
      [from, lid, minus(endRadius, half)],
      [to, cabinetHeight, minus(half, endRadius)],
      heft(1.5),
    );
  }
  const across: PartMeasure = times(-1, plus(near, times(0.5, cabinetWidth)));
  const reader: PartMeasure = plus(
    minus(endRadius, half),
    size.readerInset,
    times(0.5, readerLength),
  );
  solids.reader = boxSolid(
    "abs",
    [readerWidth, size.readerHeight, readerLength],
    [across, plus(cabinetHeight, times(0.5, size.readerHeight)), reader],
    heft(0.4),
  );
  return {
    solids,
    sites: {
      cardReader: padContact(
        [readerWidth, readerLength],
        [across, plus(cabinetHeight, size.readerHeight), reader],
        facing("+y"),
      ),
      passageCorridor: passageContact(
        [minus(passageWidth, taken), cabinetHeight],
        [0, 0, 0],
        facing("+y"),
      ),
    },
  };
}
