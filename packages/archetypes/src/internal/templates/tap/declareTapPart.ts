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
import type { AutoMovieArchetypeTap } from "../../../templates/architecture/AutoMovieArchetypeTap";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

/** Declare a mixer tap on its counter, whose lever turns from cold at 0 to hot. */
export function declareTapPart(params: AutoMovieArchetypeTap.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = 1, stream, drawings, ...stated } = params;
  const height: Measure = stated.height ?? 0.1575;
  const diameter: Measure = stated.diameter ?? 0.04;
  const reach: Measure = stated.reach ?? 0.1075;
  const outlet: Measure = stated.outlet ?? 0.0755;
  const spoutDiameter: Measure = stated.spoutDiameter ?? 0.02;
  const leverWidth: Measure = stated.leverWidth ?? 0.015;
  const leverHeight: Measure = stated.leverHeight ?? 0.012;
  const leverDepth: Measure = stated.leverDepth ?? 0.09;
  const turn: Measure = stated.turn ?? 90;
  const lift: Measure = stated.lift ?? 25;

  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const back: Measure = AutoMovieArchetypeMeasure.product([-1, radius]);
  const spout: Measure = AutoMovieArchetypeMeasure.product([0.5, spoutDiameter]);
  const middle: Measure = AutoMovieArchetypeMeasure.sum([back, AutoMovieArchetypeMeasure.product([0.5, leverDepth])]);
  const brass = AutoMovieArchetypeMatter.weighed("brass");

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    "solid-body": AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    "solid-spout": AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([outlet, spout]), 0], [0, 0, 1], [1, 0, 0]),
      "support",
    ),
    leverMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]),
      "support",
    ),
  };
  const mouthSite: Site = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, outlet, reach], [0, -1, 0], [1, 0, 0]),
    radius: spout,
  });
  bodyPorts.mouth = AutoMovieArchetypeLocalFrame.port(mouthSite.frame, "support");
  const bodySites: Record<string, Site> = { mouth: mouthSite };

  const turnPorts: Record<string, IAutoMoviePartPort> = {
    root: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]),
      "base",
    ),
    liftMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, height, back], [-1, 0, 0], [0, 0, 1]),
      "support",
    ),
  };

  const liftPorts: Record<string, IAutoMoviePartPort> = {
    root: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, height, back], [-1, 0, 0], [0, 0, 1]),
      "base",
    ),
    "solid-lever": AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [0, AutoMovieArchetypeMeasure.sum([height, AutoMovieArchetypeMeasure.product([0.5, leverHeight])]), middle],
        [0, 0, 0, 1],
      ),
      "support",
    ),
  };
  const gripSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [
        0,
        AutoMovieArchetypeMeasure.sum([height, leverHeight]),
        AutoMovieArchetypeMeasure.sum([back, AutoMovieArchetypeMeasure.product([0.75, leverDepth])]),
      ],
      [0, 1, 0],
      [1, 0, 0],
    ),
    width: leverWidth,
    depth: AutoMovieArchetypeMeasure.product([0.5, leverDepth]),
  });
  liftPorts.leverGrip = AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support");

  const uses: Record<string, IAutoMoviePartUse> = {
    "body-body": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...brass,
        shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: height, outer: radius, inner: 0 }] },
        weight: { type: "allocated", share: 5 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawings?.["body-body"] === undefined ? {} : { drawing: drawings["body-body"] }),
    })),
    "body-spout": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...brass,
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: spout, inner: 0 }, { y: AutoMovieArchetypeMeasure.sum([reach, spout]), outer: spout, inner: 0 }],
        },
        weight: { type: "allocated", share: 2 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawings?.["body-spout"] === undefined ? {} : { drawing: drawings["body-spout"] }),
    })),
    "lift-lever": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...brass,
        shape: { type: "box", width: leverWidth, height: leverHeight, depth: leverDepth },
        weight: { type: "allocated", share: 2 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawings?.["lift-lever"] === undefined ? {} : { drawing: drawings["lift-lever"] }),
    })),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    "body-body": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-body"), AutoMovieArchetypePart.ref("body-body", "origin")),
    "body-spout": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-spout"), AutoMovieArchetypePart.ref("body-spout", "origin")),
    "lift-lever": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lift", "solid-lever"), AutoMovieArchetypePart.ref("lift-lever", "origin")),
    lever: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "leverMount"), AutoMovieArchetypePart.ref("lever", "root"), [0, turn]),
    lift: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("lever", "liftMount"), AutoMovieArchetypePart.ref("lift", "root"), [0, lift]),
  };

  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    lever: { joint: "lever" },
    lift: { joint: "lift" },
  };
  const outputs: IAutoMoviePartOutput[] = [];
  const channels: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["channels"]>[number][] = [];

  if (stream !== undefined) {
    uses.water = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
        material: stream.material ?? "water",
        weight: { type: "drawing" },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    bodyPorts.waterOutlet = AutoMovieArchetypeLocalFrame.port(mouthSite.frame, "support");
    joins.water = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "waterOutlet"), AutoMovieArchetypePart.ref("water", "origin"));
    controls.pouring = { channel: "pouring" };
    channels.push({ id: "pouring", unit: "share", range: { least: 0, most: 1 }, rest: 0 });
    outputs.push({
      channel: "pouring",
      factor: stream.flow,
      to: { type: "stream", part: "water", speed: stream.speed, falls: stream.falls },
    } as IAutoMoviePartOutput);
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  uses.lever = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(turnPorts, {}));
  uses.lift = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(liftPorts, { leverGrip: gripSite }));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      leverGrip: AutoMovieArchetypePart.ref("lift", "leverGrip"),
    },
    sites: {
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      leverGrip: AutoMovieArchetypePart.ref("lift", "leverGrip"),
    },
    controls,
    ...(channels.length === 0 ? {} : { rig: { channels } }),
    ...(outputs.length === 0 ? {} : { outputs }),
    totalKg: mass,
  });
}
