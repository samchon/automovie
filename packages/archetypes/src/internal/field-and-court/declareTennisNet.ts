import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { HALF } from "../model-laws/HALF";
import { TENNIS_NET_PITCH } from "../racquet-geometry/TENNIS_NET_PITCH";
import { TENNIS_NET_TAPE } from "../racquet-geometry/TENNIS_NET_TAPE";
import { TENNIS_NET_TWINE } from "../racquet-geometry/TENNIS_NET_TWINE";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";
import { TENNIS_NET_CORD } from "./TENNIS_NET_CORD";
import { TENNIS_NET_POST_ABOVE } from "./TENNIS_NET_POST_ABOVE";
import { TENNIS_NET_STRAP } from "./TENNIS_NET_STRAP";
import { TENNIS_NET_THICKNESS } from "./TENNIS_NET_THICKNESS";

/**
 * Square posts outside the court with a cord that falls from them to the centre
 * strap, and the taped net under it.
 */
export function declareTennisNet(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeGoal.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTennisNet.Dimension, number>
  >;
  const { height, post, bar, mass } = values;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeTennisNet.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const across = (side: number): number =>
    sum(
      { factor: side * 0.5, powers: { width: 1 } },
      { factor: side, powers: { offset: 1 } },
    );
  const span: number = across(1);
  const tall: number = sum(
    { factor: 1, powers: { post: 1 } },
    { factor: TENNIS_NET_POST_ABOVE },
  );
  // The tape hangs from the cord's top, and the netting ends behind it.
  /** A measure of the cord, tape and twine, metres. */
  const netting = (
    ...terms: IAutoMovieModelLaw.ITerm<"cord" | "tape" | "twine">[]
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { cord: TENNIS_NET_CORD, tape: TENNIS_NET_TAPE, twine: TENNIS_NET_TWINE },
    );
  const fold: number = netting(
    { factor: 0.5, powers: { cord: 1 } },
    { factor: -0.5, powers: { tape: 1 } },
  );
  const hem: number = netting(
    { factor: 0.5, powers: { cord: 1 } },
    { factor: -1, powers: { tape: 1 } },
    { factor: 1, powers: { twine: 1 } },
  );
  const foot: number = netting({ factor: 0.5, powers: { twine: 1 } });
  const binding: number = netting(
    { factor: 1, powers: { cord: 1 } },
    { factor: 1, powers: { twine: 1 } },
  );
  const bound: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: binding,
  });
  const postHem: number = sum(
    { factor: 1, powers: { post: 1 } },
    { factor: hem },
  );
  const centreHem: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: hem },
  );
  const postFold: number = sum(
    { factor: 1, powers: { post: 1 } },
    { factor: fold },
  );
  const centreFold: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: fold },
  );
  const sides = [
    { name: "left", site: "leftPost", x: span, inner: "min" },
    { name: "right", site: "rightPost", x: across(-1), inner: "max" },
  ] as const;
  function tape(
    part: string,
    broad: number,
    from: { x: number; y: number },
    to: { x: number; y: number },
    normal: { x: number; y: number; z: number },
  ): IAutoMovieModelElement {
    const half: number = AutoMovieCoreModelCompiler.derive(HALF, { a: broad });
    return {
      id: part,
      color: "#f7f7f7",
      shape: {
        type: "sweep",
        sweep: {
          spine: {
            points: [
              { ...from, z: 0 },
              { ...to, z: 0 },
            ],
            normal,
          },
          correspondence: "parameter",
          stations: [
            {
              at: 0,
              section: {
                type: "polygon",
                points: [
                  { x: -half, y: -bound },
                  { x: half, y: -bound },
                  { x: half, y: bound },
                  { x: -half, y: bound },
                ],
              },
            },
          ],
        },
      },
    };
  }
  return {
    id,
    name: GOAL_BUILD_NAMES.tennisNet,
    dimensions,
    parts: [
      ...sides.flatMap(({ name, x }): IAutoMovieModelElement[] => [
        {
          id: `post-${name}`,
          color: "#2e5d3a",
          shape: { type: "box", width: bar, height: tall, depth: bar },
        },
        {
          id: `cord-${name}`,
          color: "#f7f7f7",
          shape: {
            type: "strut",
            radius: netting({ factor: 0.5, powers: { cord: 1 } }),
            from: { part: null, offset: { x, y: post } },
            to: { part: null, offset: { y: height } },
          },
        },
        {
          // An undrawn panel that stops the ball and weighs behind the netting.
          id: `net-${name}`,
          color: "#1d1d1d",
          density: 0.05,
          opacity: 0,
          shape: {
            type: "box",
            width: span,
            height,
            depth: TENNIS_NET_THICKNESS,
          },
        },
        {
          id: `net-twine-${name}`,
          color: "#1d1d1d",
          shape: {
            type: "net",
            corners: [
              { x: 0, y: foot },
              { x, y: foot },
              { x, y: postHem },
              { x: 0, y: centreHem },
            ],
            pitch: TENNIS_NET_PITCH,
            width: TENNIS_NET_TWINE,
            depth: TENNIS_NET_TWINE,
            lap: netting({ factor: 2 / 3, powers: { twine: 1 } }),
          },
        },
        tape(
          `net-tape-${name}`,
          TENNIS_NET_TAPE,
          { x, y: postFold },
          { x: 0, y: centreFold },
          { x: 0, y: 1, z: 0 },
        ),
      ]),
      tape(
        "net-strap",
        TENNIS_NET_STRAP,
        { x: 0, y: 0 },
        { x: 0, y: centreFold },
        { x: 1, y: 0, z: 0 },
      ),
    ],
    connections: sides.flatMap(({ name, x, inner }): IAutoMovieModelConnection[] => [
      {
        parent: { part: null, offset: { x } },
        child: { part: `post-${name}`, align: { y: "min" } },
      },
      {
        // The panel runs from the middle out to its post.
        parent: { part: null },
        child: {
          part: `net-${name}`,
          align: { x: inner, y: "min" },
        },
      },
    ]),
    sites: [
      {
        id: "top",
        kind: "ledge",
        at: { part: null, offset: { y: height } },
        length: TENNIS_NET_STRAP,
      },
      ...sides.map(
        ({
          name,
          site,
        }): IAutoMovieModelSite<AutoMovieArchetypeTennisNet.Affordance> => ({
          id: site,
          kind: "bar",
          symmetry: "half",
          at: {
            part: `post-${name}`,
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          aperture: bar,
          length: tall,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
