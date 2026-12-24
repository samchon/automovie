import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { TARGET_COLORS } from "./TARGET_COLORS";

/**
 * A target that looks along `+Z`, its back at `z = 0`: a body, and on it the
 * scoring face as one layer of rings. A ring of two colors is cut into sectors
 * that take them in turn, one in the middle of the top.
 */
export function declareTarget(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeTarget.IParams,
  form: AutoMovieArchetypeTarget.IForm,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTarget.Affordance, Dimension> {
  const colors = { ...TARGET_COLORS, ...params.colors };
  const { rings, sectors, stand } = form;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const layer = quantity<Dimension>("layer");
  const middle = quantity<Dimension>("middle");
  const face = scaled<Dimension>(0.5, quantity<Dimension>("face"));
  const half = scaled<Dimension>(0.5, width);
  const onFace = { y: middle, z: depth };
  const step = 360 / sectors;
  const parts: Node<IAutoMovieModelElement>[] = [
    form.round
      ? roundPart<Dimension>("body", half, depth, colors.body)
      : boxPart<Dimension>("body", width, height, depth, colors.body),
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    form.round
      ? placeAt<Dimension>("body", { y: middle }, undefined, { x: 90 })
      : placeAt<Dimension>("body", { y: middle }, { z: "min" }),
  ];
  const cut: string[] = [];
  const whole = (id: string, outer: Bind, color: string, inner?: Bind): void => {
    parts.push(roundPart<Dimension>(id, outer, layer, color, inner));
    connections.push(placeAt<Dimension>(id, onFace, undefined, { x: 90 }));
  };
  rings.forEach(({ to, colors: painted }, index) => {
    const outer = scaled<Dimension>(to, face);
    const inner =
      index === 0 ? undefined : scaled<Dimension>(rings[index - 1]!.to, face);
    if (painted.length === 1 || inner === undefined)
      return whole(`ring${index + 1}`, outer, colors[painted[0]], inner);
    painted.forEach((color, turn) => {
      const id = `ring${index + 1}${color}`;
      const from = 90 + (turn - 0.5) * step;
      const center = { x: 0, y: 0 };
      cut.push(id);
      parts.push({
        id,
        color: colors[color],
        shape: {
          type: "extrusion",
          outer: [
            { center, radii: { x: outer, y: outer }, from, to: from + step },
            { center, radii: { x: inner, y: inner }, from: from + step, to: from },
          ],
          depth: layer,
        },
      });
      // The copies turn about the way the target looks.
      connections.push({
        parent: { part: null, turn: { x: -90 } },
        child: { part: id, align: { z: "min" } },
      });
    });
  });
  if (form.surround) whole("surround", half, colors.surround, face);
  if (stand !== null) {
    const thick = scaled<Dimension>(0.5 * stand.thick, width);
    const foot = scaled<Dimension>(-1, thick);
    const low = difference(middle, scaled(0.5, height));
    const top = sum(middle, scaled(0.5, height));
    const ledge = scaled<Dimension>(stand.ledge, width);
    parts.push(
      ...([1, -1] as const).map((side) =>
        rodPart<Dimension>(
          side === 1 ? "legLeft" : "legRight",
          thick,
          { x: scaled(0.5 * side * stand.apart, width), y: 0, z: foot },
          { x: scaled(0.5 * side * stand.apart, width), y: top, z: foot },
          colors.stand,
          false,
        ),
      ),
      rodPart<Dimension>(
        "crossbar",
        thick,
        { x: scaled(-0.5 * stand.apart, width), y: middle, z: foot },
        { x: scaled(0.5 * stand.apart, width), y: middle, z: foot },
        colors.stand,
        false,
      ),
      rodPart<Dimension>(
        "legBack",
        thick,
        { y: middle, z: foot },
        { y: thick, z: difference(foot, scaled(stand.back, middle)) },
        colors.stand,
        true,
      ),
      boxPart<Dimension>("ledge", width, ledge, depth, colors.stand),
    );
    connections.push(placeAt<Dimension>("ledge", { y: low }, { y: "max", z: "min" }));
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: form.name,
    draw,
    parts,
    repeats:
      cut.length === 0
        ? []
        : [
            {
              parts: cut,
              at: { part: null, offset: onFace, turn: { x: 90 } },
              course: { type: "circle" },
              count: sectors / 2,
            },
          ],
    connections,
    sites: touching([
      {
        id: "face",
        at: {
          part: null,
          offset: { y: middle, z: sum(depth, layer) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: face,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: form.material },
  };
}

type Dimension = AutoMovieArchetypeTarget.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
