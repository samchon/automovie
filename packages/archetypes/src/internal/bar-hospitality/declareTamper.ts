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
import { tamperProfile } from "./tamperProfile";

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
  const { radius, face, knob, stations, grip } = tamperProfile<Dimension>(
    build, quantity("tamperDiameter"), quantity("tamperHeight"),
  );
  return {
    parts: [
      {
        id: "tamperFace",
        shape: {
          type: "cylinder",
          radius,
          height: face,
        },
        color: colors.tamperFace,
        surface: "steel",
      },
      {
        id: "tamperKnob",
        shape: {
          type: "tube",
          stations,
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
      aperture: scaled(2, grip),
      length: knob,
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
