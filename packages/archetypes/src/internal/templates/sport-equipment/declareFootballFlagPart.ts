import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a football flag as a chained row of hinged fabric strips with fold controls. */
export function declareFootballFlagPart(input: {
  readonly length?: M;
  readonly width?: M;
  readonly thickness?: M;
  readonly fold?: M;
  readonly lengths?: number;
  readonly massKg?: M;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
  readonly colors?: Readonly<Partial<Record<"flag", string>>>;
} = {}): IAutoMoviePartAssembly {
  const { INCH } = { INCH: 0.0254 };
  const length = input.length ?? 15.5 * INCH;
  const width = input.width ?? 1.9 * INCH;
  const thickness = input.thickness ?? 0.06 * INCH;
  const fold = input.fold ?? 80;
  const lengths = input.lengths ?? 5;
  const massKg = input.massKg ?? 0.02;
  const color = input.colors?.flag ?? "#e8452c";
  const strips: IAutoMovieModelDeclaration.IQuantity<string> = { dimension: "{strip.count}" };
  const drop: M = AutoMovieArchetypeMeasure.ratio(length, strips);
  const halfDrop = AutoMovieArchetypeMeasure.product([0.5, drop]);
  const halfThick = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const upperFrame = AutoMovieArchetypeLocalFrame.quaternion([0, halfDrop, 0], [-0.5, -0.5, -0.5, 0.5]);
  const lowerFrame = AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.difference(0, halfDrop), 0], [-0.5, -0.5, -0.5, 0.5]);
  const grip = AutoMovieArchetypeContact.grip({
    frame: identity,
    length: drop,
    radius: halfThick,
  });
  const foldGrip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.turns([0, halfDrop, 0], []),
    length: drop,
    radius: halfThick,
  });
  const tip = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.difference(0, halfDrop), 0], [0, -1, 0], [1, 0, 0]),
  });
  const drawing = input.drawing ?? AutoMovieArchetypeSketch.bevel<string>({
    width,
    height: drop,
    depth: thickness,
    inset: AutoMovieArchetypeMeasure.product([0.15, thickness]),
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    upper: { frame: upperFrame, accepts: "base" },
    lower: { frame: lowerFrame, accepts: "support" },
    grip: { frame: grip.frame, accepts: "support" },
    foldGrip: { frame: foldGrip.frame, accepts: "support" },
    tip: { frame: tip.frame, accepts: "support" },
  };
  const strip = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: drop, depth: thickness },
      material: "fabric",
      color,
      weight: { type: "measured", kg: AutoMovieArchetypeMeasure.ratio(massKg, strips) },
    },
    ports,
    sites: { grip, foldGrip, tip },
    drawing,
  });
  const belt = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      mount: { frame: identity, accepts: "support" },
    },
    { mount: AutoMovieArchetypeContact.point({ frame: identity }) },
  );
  const gripBody = (name: string): IAutoMoviePartAssembly.IGroupBody => {
    const held = AutoMovieArchetypePart.ref("strip", name, "{strip}");
    return { ports: { grip: held }, sites: { grip: held } };
  };
  const tipRef = AutoMovieArchetypePart.ref("strip", "tip", "{strip}");
  const count = { name: "lengths", value: lengths, least: 1, reason: "A flag hangs in one length at least." };
  return AutoMovieArchetypePart.assemble({
    base: "belt",
    uses: { belt: AutoMovieArchetypePart.use(belt) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("belt", "base"), mount: AutoMovieArchetypePart.ref("belt", "mount") },
    sites: { mount: AutoMovieArchetypePart.ref("belt", "mount") },
    groups: [
      {
        index: "strip",
        count,
        first: 1,
        atFirst: {
          uses: {
            strip: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(strip), {
              count: lengths,
              least: 1,
              first: 1,
              chain: {
                from: "lower",
                to: "upper",
                joint: {
                  type: "hinge",
                  range: [AutoMovieArchetypeMeasure.difference(0, fold), fold],
                },
                control: "fold",
              },
            }),
          },
        },
        atMiddle: gripBody("grip"),
        atLast: { ports: { tip: tipRef }, sites: { tip: tipRef } },
      },
      { index: "strip", count, first: 1, extra: 1, atMiddle: gripBody("foldGrip") },
    ],
  });
}

