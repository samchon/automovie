import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStageCarriage } from "../../../templates/weapons/AutoMovieArchetypeStageCarriage";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;
type Matter = AutoMovieArchetypeStageCarriage.Matter;

const IDENTITY = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

/** Resolve one public matter name to its measured density row. */
function densityMatter(matter: Matter): AutoMovieArchetypeMatter.Kind {
  return matter === "wood" ? "beech" : matter;
}

/** One leaf element with its matter and either measured, allocated or weighed mass. */
function elementOf(
  shape: Bind<IAutoMoviePartLeaf.Shape>,
  matter: Matter,
  budgeted: boolean,
  measured?: Measure,
): Bind<IAutoMoviePartLeaf.IElement> {
  if (measured !== undefined) {
    return { shape, material: matter, weight: { type: "measured", kg: measured } };
  }
  if (budgeted) {
    return { shape, material: matter, weight: { type: "allocated" } };
  }
  return { shape, ...AutoMovieArchetypeMatter.weighed(densityMatter(matter)), material: matter };
}

/** One plain rigid leaf whose base port is its own origin. */
function leafOf(
  shape: Bind<IAutoMoviePartLeaf.Shape>,
  matter: Matter,
  budgeted: boolean,
  measured?: Measure,
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: elementOf(shape, matter, budgeted, measured),
    ports: { base: { frame: IDENTITY, accepts: "both" } },
  });
}

/** Preserve either a direct part declaration or an already configured part use. */
function asUse(part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse {
  return "part" in part ? part : AutoMovieArchetypePart.use(part);
}

/** Declare a two-wheeled carriage placing supplied wheels on its spinning axles. */
export function declareStageCarriagePart(
  input: AutoMovieArchetypeStageCarriage.ICarriageParams,
): IAutoMoviePartAssembly {
  const {
    track,
    axleRadius,
    chassisWidth,
    chassisHeight,
    chassisLength,
    cradleHeight,
    cradleLength,
    wheelRadius,
    wheelWidth,
  } = input;
  const shoulder = input.shoulder ?? 0.01;
  const chassisMatter: Matter = input.chassisMatter ?? "wood";
  const cradleMatter: Matter = input.cradleMatter ?? "steel";
  const treadMatter: Matter = input.treadMatter ?? "iron";
  const budgeted: boolean = input.kg !== undefined;
  const top = AutoMovieArchetypeMeasure.sum([
    wheelRadius,
    AutoMovieArchetypeMeasure.product([0.5, chassisHeight]),
  ]);
  const under = AutoMovieArchetypeMeasure.difference(
    wheelRadius,
    AutoMovieArchetypeMeasure.product([0.5, chassisHeight]),
  );
  const rear = AutoMovieArchetypeMeasure.product([-0.5, chassisLength]);
  const legDepth = AutoMovieArchetypeMeasure.product([0.25, chassisHeight]);
  const arm = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(
      AutoMovieArchetypeMeasure.sum([track, wheelWidth]),
      chassisWidth,
    ),
  ]);
  const halfArm = AutoMovieArchetypeMeasure.product([0.5, arm]);
  const halfTrack = AutoMovieArchetypeMeasure.product([0.5, track]);
  const reach = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([0.5, wheelWidth]),
    shoulder,
  );
  const leftX = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.sum([chassisWidth, arm]),
  ]);
  const rightX = AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([chassisWidth, arm])]);
  const raisedX = AutoMovieArchetypeMeasure.product([-1, halfTrack]);
  const chassisPlacement = AutoMovieArchetypeLocalFrame.turns([0, wheelRadius, 0], []);
  const legPlacement = AutoMovieArchetypeLocalFrame.turns([
    0,
    AutoMovieArchetypeMeasure.product([0.5, under]),
    AutoMovieArchetypeMeasure.sum([rear, AutoMovieArchetypeMeasure.product([0.5, legDepth])]),
  ], []);
  const leftArmPlacement = AutoMovieArchetypeLocalFrame.facing([leftX, wheelRadius, 0], [1, 0, 0], [0, 0, 1]);
  const rightArmPlacement = AutoMovieArchetypeLocalFrame.facing([rightX, wheelRadius, 0], [1, 0, 0], [0, 0, 1]);
  const leftAxlePlacement = AutoMovieArchetypeLocalFrame.facing([halfTrack, wheelRadius, 0], [1, 0, 0], [0, 0, 1]);
  const rightAxlePlacement = AutoMovieArchetypeLocalFrame.facing([raisedX, wheelRadius, 0], [1, 0, 0], [0, 0, 1]);
  const elevationPlacement = AutoMovieArchetypeLocalFrame.facing([0, top, 0], [-1, 0, 0], [0, 0, 1]);
  const propMountPlacement = AutoMovieArchetypeLocalFrame.turns([
    0,
    AutoMovieArchetypeMeasure.sum([top, cradleHeight]),
    0,
  ], []);
  const cradleMountPlacement = AutoMovieArchetypeLocalFrame.turns([
    0,
    AutoMovieArchetypeMeasure.sum([
      top,
      AutoMovieArchetypeMeasure.product([0.5, cradleHeight]),
    ]),
    0,
  ], []);
  const trailGrip = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.facing([0, wheelRadius, rear], [0, 0, -1], [1, 0, 0]),
    width: chassisWidth,
    depth: chassisHeight,
    material: chassisMatter,
  });
  const elevatingGrip = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.facing([
      0,
      AutoMovieArchetypeMeasure.sum([
        top,
        AutoMovieArchetypeMeasure.product([0.5, cradleHeight]),
      ]),
      AutoMovieArchetypeMeasure.product([-0.5, cradleLength]),
    ], [0, 0, -1], [1, 0, 0]),
    width: chassisWidth,
    depth: cradleHeight,
    material: cradleMatter,
  });

  const frame = AutoMovieArchetypePart.frame({
    base: { frame: IDENTITY, accepts: "both" },
    chassisMount: { frame: chassisPlacement, accepts: "support" },
    legMount: { frame: legPlacement, accepts: "support" },
    leftArmMount: { frame: leftArmPlacement, accepts: "support" },
    rightArmMount: { frame: rightArmPlacement, accepts: "support" },
    "joint:leftSpin": { frame: leftAxlePlacement, accepts: "support" },
    "joint:rightSpin": { frame: rightAxlePlacement, accepts: "support" },
    "joint:elevation": { frame: elevationPlacement, accepts: "support" },
    displayTrimMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, top, AutoMovieArchetypeMeasure.product([0.5, chassisLength])], []), accepts: "support" },
  }, { trailGrip });

  const leftSpin = AutoMovieArchetypePart.frame({
    base: { frame: leftAxlePlacement, accepts: "both" },
    wheelMount: { frame: leftAxlePlacement, accepts: "support" },
  });
  const rightSpin = AutoMovieArchetypePart.frame({
    base: { frame: rightAxlePlacement, accepts: "both" },
    wheelMount: { frame: rightAxlePlacement, accepts: "support" },
  });
  const elevation = AutoMovieArchetypePart.frame({
    base: { frame: elevationPlacement, accepts: "both" },
    cradleMount: { frame: cradleMountPlacement, accepts: "support" },
    propMount: { frame: propMountPlacement, accepts: "support" },
  }, { elevatingGrip });

  const chassis = leafOf(
    { type: "box", width: chassisWidth, height: chassisHeight, depth: chassisLength },
    chassisMatter,
    budgeted,
  );
  const leg = leafOf(
    { type: "box", width: chassisWidth, height: under, depth: legDepth },
    chassisMatter,
    budgeted,
  );
  const leftArm = leafOf(
    {
      type: "tube",
      stations: [
        { y: AutoMovieArchetypeMeasure.product([-1, halfArm]), outer: axleRadius },
        { y: halfArm, outer: axleRadius },
      ],
    },
    "steel",
    budgeted,
  );
  const rightArm = leafOf(
    {
      type: "tube",
      stations: [
        { y: AutoMovieArchetypeMeasure.product([-1, halfArm]), outer: axleRadius },
        { y: halfArm, outer: axleRadius },
      ],
    },
    "steel",
    budgeted,
  );
  const cradle = leafOf(
    { type: "box", width: chassisWidth, height: cradleHeight, depth: cradleLength },
    cradleMatter,
    budgeted,
    input.cradleKg,
  );
  const uses: Record<string, IAutoMoviePartUse> = {
    frame: AutoMovieArchetypePart.use(frame),
    chassis: AutoMovieArchetypePart.use(chassis),
    leg: AutoMovieArchetypePart.use(leg),
    leftArm: AutoMovieArchetypePart.use(leftArm),
    rightArm: AutoMovieArchetypePart.use(rightArm),
    leftSpin: AutoMovieArchetypePart.use(leftSpin),
    rightSpin: AutoMovieArchetypePart.use(rightSpin),
    leftWheel: asUse(input.leftWheel),
    rightWheel: asUse(input.rightWheel),
    elevation: AutoMovieArchetypePart.use(elevation),
    cradle: AutoMovieArchetypePart.use(cradle),
    ...(input.displayTrim === undefined ? {} : { displayTrim: asUse(input.displayTrim) }),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    chassis: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", "chassisMount"),
      AutoMovieArchetypePart.ref("chassis", "base"),
    ),
    leg: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", "legMount"),
      AutoMovieArchetypePart.ref("leg", "base"),
    ),
    leftArm: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", "leftArmMount"),
      AutoMovieArchetypePart.ref("leftArm", "base"),
    ),
    rightArm: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", "rightArmMount"),
      AutoMovieArchetypePart.ref("rightArm", "base"),
    ),
    leftSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", "joint:leftSpin"),
      AutoMovieArchetypePart.ref("leftSpin", "base"),
      "endless",
    ),
    rightSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", "joint:rightSpin"),
      AutoMovieArchetypePart.ref("rightSpin", "base"),
      "endless",
    ),
    leftWheel: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("leftSpin", "wheelMount"),
      AutoMovieArchetypePart.ref("leftWheel", "base"),
    ),
    rightWheel: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rightSpin", "wheelMount"),
      AutoMovieArchetypePart.ref("rightWheel", "base"),
    ),
    elevation: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", "joint:elevation"),
      AutoMovieArchetypePart.ref("elevation", "base"),
      input.elevationRange,
    ),
    cradle: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("elevation", "cradleMount"),
      AutoMovieArchetypePart.ref("cradle", "base"),
    ),
    ...(input.displayTrim === undefined ? {} : {
      displayTrim: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("frame", "displayTrimMount"),
        AutoMovieArchetypePart.ref("displayTrim", "base"),
      ),
    }),
  };
  const negativeReach = AutoMovieArchetypeMeasure.product([-1, reach]);
  const roadInterval: readonly [Measure, Measure] = [negativeReach, reach];
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      propMount: AutoMovieArchetypePart.ref("elevation", "propMount"),
    },
    controls: {
      leftSpin: { joint: "leftSpin" },
      rightSpin: { joint: "rightSpin" },
      elevation: { joint: "elevation" },
    },
    sites: {
      trailGrip: AutoMovieArchetypePart.ref("frame", "trailGrip"),
      elevatingGrip: AutoMovieArchetypePart.ref("elevation", "elevatingGrip"),
      leftRim: AutoMovieArchetypePart.ref("leftWheel", "rim"),
      rightRim: AutoMovieArchetypePart.ref("rightWheel", "rim"),
    },
    bands: {
      leftRoad: {
        at: AutoMovieArchetypePart.ref("leftSpin", "base"),
        axis: { joint: "leftSpin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheelRadius,
        interval: roadInterval,
        material: treadMatter,
      },
      rightRoad: {
        at: AutoMovieArchetypePart.ref("rightSpin", "base"),
        axis: { joint: "rightSpin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheelRadius,
        interval: roadInterval,
        material: treadMatter,
      },
    },
    ...(input.kg === undefined ? {} : { totalKg: input.kg }),
  });
}
