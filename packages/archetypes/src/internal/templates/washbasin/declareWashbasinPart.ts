import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartOutput,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeWashbasin } from "../../../templates/architecture/AutoMovieArchetypeWashbasin";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

/** Declare a washbasin that hangs on the wall at `Z = 0`, with its mixer behind the bowl. */
export function declareWashbasinPart(
  params: AutoMovieArchetypeWashbasin.IPartParams = {},
): IAutoMoviePartAssembly {
  const { mass = 16, stream, drawings, ...stated } = params;
  const width: Measure = stated.width ?? 0.54;
  const depth: Measure = stated.depth ?? 0.46;
  const rim: Measure = stated.rim ?? 0.865;
  const basinDepth: Measure = stated.basinDepth ?? 0.257;
  const bowlWidth: Measure = stated.bowlWidth ?? 0.406;
  const bowlDepth: Measure = stated.bowlDepth ?? 0.254;
  const floorThickness: Measure = stated.floorThickness ?? 0.015;
  const tapHeight: Measure = stated.tapHeight ?? 0.1575;
  const tapDiameter: Measure = stated.tapDiameter ?? 0.04;
  const tapOutlet: Measure = stated.tapOutlet ?? 0.0755;
  const tapReach: Measure = stated.tapReach ?? 0.1075;
  const spoutDiameter: Measure = stated.spoutDiameter ?? 0.02;
  const leverWidth: Measure = stated.leverWidth ?? 0.015;
  const leverHeight: Measure = stated.leverHeight ?? 0.012;
  const leverDepth: Measure = stated.leverDepth ?? 0.09;
  const leverTurn: Measure = stated.leverTurn ?? 50;
  const leverLift: Measure = stated.leverLift ?? 39;

  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const middle: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const under: Measure = AutoMovieArchetypeMeasure.difference(rim, basinDepth);
  const holeX0: Measure = AutoMovieArchetypeMeasure.product([-0.5, bowlWidth]);
  const holeX1: Measure = AutoMovieArchetypeMeasure.product([0.5, bowlWidth]);
  const holeZ0: Measure = AutoMovieArchetypeMeasure.difference(middle, AutoMovieArchetypeMeasure.product([0.5, bowlDepth]));
  const holeZ1: Measure = AutoMovieArchetypeMeasure.sum([middle, AutoMovieArchetypeMeasure.product([0.5, bowlDepth])]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const porcelain = AutoMovieArchetypeMatter.weighed("porcelain");

  const addBlock = (key: string, low: Point, high: Point): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...porcelain,
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share: 3 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [
          AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
          AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
          AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
        ],
        [0, 0, 0, 1],
      ),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  addBlock("basinRight", [negX, under, 0], [holeX0, rim, depth]);
  addBlock("basinLeft", [holeX1, under, 0], [x, rim, depth]);
  addBlock("basinBack", [holeX0, under, 0], [holeX1, rim, holeZ0]);
  addBlock("basinFront", [holeX0, under, holeZ1], [holeX1, rim, depth]);
  addBlock("floor", [negX, AutoMovieArchetypeMeasure.difference(under, floorThickness), 0], [x, under, depth]);

  const edgeSite: Site = AutoMovieArchetypeContact.edge({
    frame: AutoMovieArchetypeLocalFrame.facing([0, rim, depth], [0, 1, 0], [1, 0, 0]),
    length: width,
  });
  const bowlSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, rim, middle], [0, 1, 0], [1, 0, 0]),
    width: bowlWidth,
    depth: bowlDepth,
  });
  bodyPorts.edge = AutoMovieArchetypeLocalFrame.port(edgeSite.frame, "support");
  bodyPorts.bowl = AutoMovieArchetypeLocalFrame.port(bowlSite.frame, "support");
  bodySites.edge = edgeSite;
  bodySites.bowl = bowlSite;

  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, tapDiameter]);
  const back: Measure = AutoMovieArchetypeMeasure.product([-1, radius]);
  const spout: Measure = AutoMovieArchetypeMeasure.product([0.5, spoutDiameter]);
  const leverMid: Measure = AutoMovieArchetypeMeasure.sum([back, AutoMovieArchetypeMeasure.product([0.5, leverDepth])]);
  const brass = AutoMovieArchetypeMatter.weighed("brass");
  const mixerMouthSite: Site = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, tapOutlet, tapReach], [0, -1, 0], [1, 0, 0]),
    radius: spout,
  });
  const mixerGripSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [
        0,
        AutoMovieArchetypeMeasure.sum([tapHeight, leverHeight]),
        AutoMovieArchetypeMeasure.sum([back, AutoMovieArchetypeMeasure.product([0.75, leverDepth])]),
      ],
      [0, 1, 0],
      [1, 0, 0],
    ),
    width: leverWidth,
    depth: AutoMovieArchetypeMeasure.product([0.5, leverDepth]),
  });

  const mixerBodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    "solid-body": AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    "solid-spout": AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([tapOutlet, spout]), 0], [0, 0, 1], [1, 0, 0]),
      "support",
    ),
    tapMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, tapHeight, 0], [0, 1, 0], [1, 0, 0]),
      "support",
    ),
    mouth: AutoMovieArchetypeLocalFrame.port(mixerMouthSite.frame, "support"),
  };
  const mixerUses: Record<string, IAutoMoviePartUse> = {
    "body-body": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...brass,
        shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: tapHeight, outer: radius, inner: 0 }] },
        weight: { type: "allocated", share: 5 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    "body-spout": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...brass,
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: spout, inner: 0 }, { y: AutoMovieArchetypeMeasure.sum([tapReach, spout]), outer: spout, inner: 0 }],
        },
        weight: { type: "allocated", share: 2 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    "lift-lever": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...brass,
        shape: { type: "box", width: leverWidth, height: leverHeight, depth: leverDepth },
        weight: { type: "allocated", share: 2 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
  };
  const mixerJoins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    "body-body": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-body"), AutoMovieArchetypePart.ref("body-body", "origin")),
    "body-spout": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-spout"), AutoMovieArchetypePart.ref("body-spout", "origin")),
    "lift-lever": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lift", "solid-lever"), AutoMovieArchetypePart.ref("lift-lever", "origin")),
    tap: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "tapMount"),
      AutoMovieArchetypePart.ref("tap", "root"),
      [AutoMovieArchetypeMeasure.product([-1, leverTurn]), leverTurn],
    ),
    lift: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("tap", "liftMount"),
      AutoMovieArchetypePart.ref("lift", "root"),
      [0, leverLift],
    ),
  };
  const mixerControls: Record<string, IAutoMoviePartAssembly.Control> = {
    tap: { joint: "tap" },
    lift: { joint: "lift" },
  };
  const mixerOutputs: IAutoMoviePartOutput[] = [];
  const mixerChannels: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["channels"]>[number][] = [];
  if (stream !== undefined) {
    mixerUses.water = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
        material: stream.material ?? "water",
        weight: { type: "drawing" },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    mixerBodyPorts.waterOutlet = AutoMovieArchetypeLocalFrame.port(mixerMouthSite.frame, "support");
    mixerJoins.water = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "waterOutlet"), AutoMovieArchetypePart.ref("water", "origin"));
    mixerControls.pouring = { channel: "pouring" };
    mixerChannels.push({ id: "pouring", unit: "share", range: { least: 0, most: 1 }, rest: 0 });
    mixerOutputs.push({
      channel: "pouring",
      factor: stream.flow,
      to: { type: "stream", part: "water", speed: stream.speed, falls: stream.falls },
    } as IAutoMoviePartOutput);
  }
  mixerUses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mixerBodyPorts, { mouth: mixerMouthSite }));
  mixerUses.tap = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
    root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, tapHeight, 0], [0, 1, 0], [1, 0, 0]), "base"),
    liftMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, tapHeight, back], [-1, 0, 0], [0, 0, 1]), "support"),
  }, {}));
  mixerUses.lift = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
    root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, tapHeight, back], [-1, 0, 0], [0, 0, 1]), "base"),
    "solid-lever": AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [0, AutoMovieArchetypeMeasure.sum([tapHeight, AutoMovieArchetypeMeasure.product([0.5, leverHeight])]), leverMid],
        [0, 0, 0, 1],
      ),
      "support",
    ),
    grip: AutoMovieArchetypeLocalFrame.port(mixerGripSite.frame, "support"),
  }, { grip: mixerGripSite }));

  const mixer = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: mixerUses,
    joins: mixerJoins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      grip: AutoMovieArchetypePart.ref("lift", "grip"),
    },
    sites: {
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      grip: AutoMovieArchetypePart.ref("lift", "grip"),
    },
    controls: mixerControls,
    ...(mixerChannels.length === 0 ? {} : { rig: { channels: mixerChannels } }),
    ...(mixerOutputs.length === 0 ? {} : { outputs: mixerOutputs }),
    totalKg: 1.5,
  });

  const mixerZ: Measure = AutoMovieArchetypeMeasure.product([0.25, AutoMovieArchetypeMeasure.difference(depth, bowlDepth)]);
  bodyPorts.mixerMount = AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.quaternion([0, rim, mixerZ], [0, 0, 0, 1]),
    "support",
  );
  uses.mixer = AutoMovieArchetypePart.use(mixer);
  joins.mixer = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "mixerMount"), AutoMovieArchetypePart.ref("mixer", "base"));
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      edge: AutoMovieArchetypePart.ref("body", "edge"),
      bowl: AutoMovieArchetypePart.ref("body", "bowl"),
      mouth: AutoMovieArchetypePart.ref("mixer", "mouth"),
      leverGrip: AutoMovieArchetypePart.ref("mixer", "grip"),
    },
    sites: {
      edge: AutoMovieArchetypePart.ref("body", "edge"),
      bowl: AutoMovieArchetypePart.ref("body", "bowl"),
      mouth: AutoMovieArchetypePart.ref("mixer", "mouth"),
      leverGrip: AutoMovieArchetypePart.ref("mixer", "grip"),
    },
    controls: {
      tap: AutoMovieArchetypePart.ref("mixer", "tap"),
      lift: AutoMovieArchetypePart.ref("mixer", "lift"),
      ...(stream === undefined ? {} : { pouring: AutoMovieArchetypePart.ref("mixer", "pouring") }),
    },
    totalKg: mass,
  });
}
