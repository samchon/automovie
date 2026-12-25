import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/** A tamper standing on its face at `on`: a steel face under a wooden knob. */
export function declareTamper(props: {
  /** The place the face stands on. */
  on: Node<IAutoMovieModelAnchor>;

  /** The face's and the knob's shares. */
  build: AutoMovieArchetypeBarHospitality.ITamperBuild;

  /** The face's and the knob's colors. */
  colors: Readonly<
    Record<AutoMovieArchetypeBarHospitality.TamperColored, string>
  >;
}): ITamper {
  const { on, build, colors } = props;
  const radius = scaled(0.5, quantity<Dimension>("tamperDiameter"));
  const height = quantity<Dimension>("tamperHeight");
  const knob: number = 1 - build.tamperFace;
  const widest: number = Math.max(
    ...build.tamperKnob.map(([, share]) => share),
  );
  return {
    parts: [
      {
        id: "tamperFace",
        shape: {
          type: "cylinder",
          radius,
          height: scaled(build.tamperFace, height),
        },
        color: colors.tamperFace,
        surface: "steel",
      },
      {
        id: "tamperKnob",
        shape: {
          type: "tube",
          stations: build.tamperKnob.map(([y, share]) => ({
            y: scaled(knob * y, height),
            outer: scaled(share, radius),
          })),
        },
        color: colors.tamperKnob,
        surface: "wood",
      },
    ],
    connections: [
      { parent: on, child: { part: "tamperFace", align: { y: "min" } } },
      {
        parent: { part: "tamperFace", align: { y: "max" } },
        child: { part: "tamperKnob", align: { y: "min" } },
      },
    ],
    grip: {
      id: "tamper",
      symmetry: "round",
      at: {
        part: "tamperKnob",
        align: { y: "center" },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
      },
      aperture: scaled(2 * widest, radius),
      length: scaled(knob, height),
    },
  };
}
type Dimension = AutoMovieArchetypeBarHospitality.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** A tamper's parts, their connections and its hold. */
interface ITamper {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];

  /** The hold round the whole knob. */
  grip: Node<IAutoMovieModelSite<AutoMovieArchetypeBarHospitality.Affordance>>;
}
