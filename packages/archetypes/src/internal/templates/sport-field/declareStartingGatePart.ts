import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];

/** Declare a horse-racing starting gate with padded partitions, posts, beams, paired front leaves, rear doors and finishes. */
export function declareStartingGatePart(input: {
  readonly stalls?: number;
  readonly pitch?: Measure;
  readonly depth?: Measure;
  readonly height?: Measure;
  readonly doorHeight?: Measure;
  readonly doorFoot?: Measure;
  readonly partition?: Measure;
  readonly leafThickness?: Measure;
  readonly swing?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"frame" | "door" | "partition", string>>>;
} = {}): IAutoMoviePartAssembly {
  const count = {
    name: "stalls",
    value: input.stalls ?? 14,
    least: 1,
    reason: "The gate starts at least one runner.",
  };
  const pitch = input.pitch ?? 2.5;
  const depth = input.depth ?? 2.6;
  const height = input.height ?? 2.6;
  const doorHeight = input.doorHeight ?? 1.2;
  const doorFoot = input.doorFoot ?? 0.3;
  const partition = input.partition ?? 0.08;
  const leafThickness = input.leafThickness ?? 0.03;
  const swing = input.swing ?? 105;
  const colors = {
    frame: input.colors?.frame ?? "#d8d8d8",
    door: input.colors?.door ?? "#c8102e",
    partition: input.colors?.partition ?? "#2f6b3a",
  };
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const clear = AutoMovieArchetypeMeasure.difference(pitch, partition);
  const midDoor = AutoMovieArchetypeMeasure.sum([doorFoot, AutoMovieArchetypeMeasure.product([0.5, doorHeight])]);
  const thin = AutoMovieArchetypeMeasure.product([0.5, leafThickness]);
  const rear = AutoMovieArchetypeMeasure.product([-1, depth]);
  const halfDepth = AutoMovieArchetypeMeasure.product([-0.5, depth]);
  const halfPart = AutoMovieArchetypeMeasure.product([0.5, partition]);
  const stallsDim: Measure = { dimension: "{stall.count}" };
  const k: Measure = { dimension: "{stall}" };
  const x = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(k, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(stallsDim, 1)])),
    pitch,
  ]);
  const partX = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(k, AutoMovieArchetypeMeasure.product([0.5, stallsDim])),
    pitch,
  ]);
  const ends = [["front", 0], ["rear", rear]] as const;

  const makeLeaf = (
    shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
    color: string,
    drawing?: IAutoMoviePartLeaf["drawing"],
    baseFrame: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string> = identity,
  ) => AutoMovieArchetypePart.leaf({
    element: { ...steel, color, shape },
    ports: { base: { frame: baseFrame, accepts: "both" } },
    ...(drawing === undefined ? {} : { drawing }),
  });

  const makeBeams = (total: Measure): { uses: Record<string, IAutoMoviePartUse>; joins: Record<string, IAutoMoviePartAssembly["joins"][string]>; childPorts: Record<string, Record<string, IAutoMoviePartPort>> } => {
    const beamW = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([total, pitch]), partition]);
    const beamY = AutoMovieArchetypeMeasure.difference(height, halfPart);
    const uses: Record<string, IAutoMoviePartUse> = {};
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    const gatePorts: Record<string, IAutoMoviePartPort> = {};
    for (const [end, z] of ends) {
      const name = `${end}Beam`;
      gatePorts[`${name}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns([0, beamY, z], []), accepts: "support" };
      uses[name] = AutoMovieArchetypePart.use(makeLeaf({ type: "box", width: beamW, height: partition, depth: partition }, colors.frame, SPORT_FIELD_DRAWINGS.tubeX));
      joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("gate", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
    }
    return { uses, joins, childPorts: { gate: gatePorts } };
  };

  const makePartition = (atX: Measure, suffix: string): { uses: Record<string, IAutoMoviePartUse>; joins: Record<string, IAutoMoviePartAssembly["joins"][string]>; childPorts: Record<string, Record<string, IAutoMoviePartPort>> } => {
    const uses: Record<string, IAutoMoviePartUse> = {};
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    const gatePorts: Record<string, IAutoMoviePartPort> = {};
    const pName = `partition${suffix}`;
    gatePorts[`${pName}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns([atX, midDoor, halfDepth], []), accepts: "support" };
    uses[pName] = AutoMovieArchetypePart.use(makeLeaf({ type: "box", width: partition, height: doorHeight, depth }, colors.partition, SPORT_FIELD_DRAWINGS.matX));
    joins[pName] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("gate", `${pName}Mount`), AutoMovieArchetypePart.ref(pName, "base"));
    for (const [end, z] of ends) {
      const postName = `${end}Post${suffix}`;
      gatePorts[`${postName}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns([atX, 0, z], []), accepts: "support" };
      uses[postName] = AutoMovieArchetypePart.use(makeLeaf({ type: "tube", stations: [{ y: 0, outer: halfPart }, { y: height, outer: halfPart }] }, colors.frame, SPORT_FIELD_DRAWINGS.cappedPost));
      joins[postName] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("gate", `${postName}Mount`), AutoMovieArchetypePart.ref(postName, "base"));
    }
    return { uses, joins, childPorts: { gate: gatePorts } };
  };

  const hang = (
    name: string,
    drawing: IAutoMoviePartLeaf["drawing"],
    width: Measure,
    at: Point,
    side: 1 | -1,
    face: 1 | -1,
    drive?: "follower",
  ): IAutoMoviePartAssembly.IGroupBody => {
    const leaf = `${name}Leaf`;
    const port = `joint/${name}`;
    const hingeTurn: AutoMovieArchetypeLocalFrame.Turn[] = side === face ? [] : [{ axis: "x", degrees: 180 }];
    const worldHingeFrame = AutoMovieArchetypeLocalFrame.turns([
      AutoMovieArchetypeMeasure.sum([at[0], AutoMovieArchetypeMeasure.product([0.5 * side, width])]),
      at[1],
      AutoMovieArchetypeMeasure.sum([at[2], AutoMovieArchetypeMeasure.product([face, thin])]),
    ], hingeTurn);
    const localHingeFrame = AutoMovieArchetypeLocalFrame.turns([
      AutoMovieArchetypeMeasure.product([0.5 * side, width]),
      0,
      AutoMovieArchetypeMeasure.product([face, thin]),
    ], hingeTurn);
    const leafSite = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([-1, thin])], [0, 0, -1], [1, 0, 0]),
      width,
      depth: doorHeight,
    });
    const leafPart = AutoMovieArchetypePart.leaf({
      element: { ...steel, color: colors.door, shape: { type: "box", width, height: doorHeight, depth: leafThickness } },
      ports: { [port]: { frame: localHingeFrame, accepts: "base" }, base: { frame: identity, accepts: "both" } },
      sites: { [name]: leafSite },
      drawing,
    });
    return {
      uses: { [leaf]: AutoMovieArchetypePart.use(leafPart) },
      childPorts: { gate: { [port]: { frame: worldHingeFrame, accepts: "support" } } },
      sites: { [name]: AutoMovieArchetypePart.ref(leaf, name) },
      joins: {
        [name]: AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref("gate", port),
          AutoMovieArchetypePart.ref(leaf, port),
          [0, swing],
          ...(drive === undefined ? [] : [{ drive }]),
        ),
      },
      controls: { [name]: { joint: name } },
      ...(drive === undefined ? {} : {
        rig: {
          couplings: [AutoMovieArchetypeCoupling.follow({ id: `${name}Follow`, leader: "door0", follower: name })],
        },
      }),
    };
  };

  const door = (side: 1 | -1, drive?: "follower") => hang(
    "door{leaf.flat}",
    SPORT_FIELD_DRAWINGS.gateLeafFront,
    AutoMovieArchetypeMeasure.product([0.5, clear]),
    [AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.25 * side, clear])]), midDoor, 0],
    side,
    1,
    drive,
  );

  const pair = (drive?: "follower"): IAutoMoviePartAssembly.IGroup => ({
    index: "leaf",
    count: { name: "leaves", value: 2, least: 2, reason: "A stall has two front leaves." },
    atFirst: door(-1, drive),
    atLast: door(1, "follower"),
  });

  const firstBeams = makeBeams(stallsDim);
  const eachPart = makePartition(partX, "{stall}");
  const bareBeams = makeBeams(0);
  const barePart = makePartition(0, "0");
  const rearDoor = hang("rear{stall}", SPORT_FIELD_DRAWINGS.gateLeafRear, clear, [x, midDoor, rear], 1, -1);

  const gateFrame = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
  });

  return AutoMovieArchetypePart.assemble({
    base: "gate",
    uses: { gate: AutoMovieArchetypePart.use(gateFrame) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("gate", "base") },
    groups: [
      {
        index: "stall",
        count,
        extra: 1,
        each: eachPart,
        atFirst: firstBeams,
      },
      {
        index: "stall",
        count,
        each: {
          ...rearDoor,
          childSites: {
            gate: {
              "stall{stall}": AutoMovieArchetypeContact.pad({
                frame: AutoMovieArchetypeLocalFrame.turns([x, 0, halfDepth], []),
                width: clear,
                depth,
              }),
            },
          },
          sites: {
            ...rearDoor.sites,
            "stall{stall}": AutoMovieArchetypePart.ref("gate", "stall{stall}"),
          },
        },
        atFirst: { groups: [pair()] },
        afterFirst: { groups: [pair("follower")] },
        empty: {
          uses: { ...bareBeams.uses, ...barePart.uses },
          joins: { ...bareBeams.joins, ...barePart.joins },
          childPorts: { gate: { ...bareBeams.childPorts.gate, ...barePart.childPorts.gate } },
        },
      },
    ],
    totalKg: input.massKg ?? 3500,
  });
}
