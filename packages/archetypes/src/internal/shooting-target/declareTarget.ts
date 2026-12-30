import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { TARGET_COLORS } from "./TARGET_COLORS";
import { WIRE_DIGITS } from "./WIRE_DIGITS";

/**
 * A target that looks along `+Z`, its back at `z = 0`: a body, and on it the
 * scoring face as one layer of rings. A ring of two colors is cut into sectors
 * that take them in turn, one in the middle of the top. Numbers of bent wire lie on
 * the surround, each upright as seen from the middle.
 */
export function declareTarget(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeTarget.IParams,
  form: AutoMovieArchetypeTarget.IForm,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTarget.Affordance, Dimension> {
  const colors = { ...TARGET_COLORS, ...params.colors };
  const { rings, sectors, numbers, stand } = form;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const layer = quantity<Dimension>("layer");
  const middle = quantity<Dimension>("middle");
  const face = scaled<Dimension>(0.5, quantity<Dimension>("face"));
  const half = scaled<Dimension>(0.5, width);
  const onFace = { y: middle, z: depth };
  const step = quotient<Dimension>(360, sectors);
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
  const sectorsByColor: Node<IAutoMovieModelElement>[] = [];
  const sectorConnections: Node<IAutoMovieModelConnection>[] = [];
  const repeats: Node<IAutoMovieModelRepeat>[] = [];
  const whole = (
    id: string,
    outer: Bind,
    color: string,
    inner?: Bind,
  ): void => {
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
      const from = sum<Dimension>(90, scaled<Dimension>(difference<Dimension>(turn, 0.5), step));
      const end = sum<Dimension>(from, step);
      const center = { x: 0, y: 0 };
      sectorsByColor.push({
        id,
        color: colors[color],
        shape: {
          type: "extrusion",
          outer: [
            { center, radii: { x: outer, y: outer }, from, to: end },
            { center, radii: { x: inner, y: inner }, from: end, to: from },
          ],
          depth: layer,
        },
      });
      // The copies turn about the way the target looks.
      sectorConnections.push({
        parent: { part: null, turn: { x: -90 } },
        child: { part: id, align: { z: "min" } },
      });
    });
  });
  if (form.surround) whole("surround", half, colors.surround, face);
  if (numbers !== null) {
    const tall = scaled<Dimension>(numbers.height, width);
    const wire = scaled<Dimension>(scaled<Dimension>(0.5, numbers.wire), width);
    const out = scaled<Dimension>(0.5, sum(face, half));
    // Every digit is one wire, laid wherever a number of the ring has it.
    const written = numbers.order.flatMap((number, turn) =>
      Array.from(String(number)).map((digit, index, digits) => ({
        digit,
        turn: quotient<Dimension>(scaled<Dimension>(-360, turn), numbers.order.length),
        along: scaled<Dimension>(numbers.advance, difference<Dimension>(
          index, scaled<Dimension>(0.5, difference<Dimension>(digits.length, 1)),
        )),
      })),
    );
    // The draw owns invalid labels. Only the declared alphabet has wire paths.
    for (const [digit, stations] of Object.entries(WIRE_DIGITS)) {
      const occurrences = written.filter((sign) => sign.digit === digit);
      if (occurrences.length === 0) continue;
      const id = `digit${digit}`;
      parts.push({
        id,
        color: colors.numbers,
        shape: {
          type: "path",
          radius: wire,
          round: true,
          points: stations.map((station) =>
            "at" in station
              ? {
                  x: scaled<Dimension>(station.at[0], tall),
                  y: scaled<Dimension>(station.at[1], tall),
                  z: 0,
                }
              : {
                  center: {
                    x: scaled<Dimension>(station.center[0], tall),
                    y: scaled<Dimension>(station.center[1], tall),
                  },
                  radii: {
                    x: scaled<Dimension>(station.radii[0], tall),
                    y: scaled<Dimension>(station.radii[1], tall),
                  },
                  from: station.from,
                  to: station.to,
                },
          ),
        },
      });
      connections.push(placeAt<Dimension>(id, {}));
      repeats.push({
        parts: [id],
        course: {
          type: "places",
          places: occurrences.map(
            ({ turn, along }) => ({
              part: null,
              offset: { y: middle, z: sum(sum(depth, layer), wire) },
              turn: { z: turn },
              reach: { x: scaled<Dimension>(along, tall), y: out },
            }),
          ),
        },
      });
    }
  }
  if (stand !== null) {
    const thick = scaled<Dimension>(scaled<Dimension>(0.5, stand.thick), width);
    const foot = scaled<Dimension>(-1, thick);
    const spacing = scaled<Dimension>(scaled<Dimension>(0.5, stand.apart), width);
    const low = difference(middle, scaled(0.5, height));
    const top = sum(middle, scaled(0.5, height));
    const ledge = scaled<Dimension>(stand.ledge, width);
    parts.push(
      ...([1, -1] as const).map((side) =>
        rodPart<Dimension>(
          side === 1 ? "legLeft" : "legRight",
          thick,
          { x: scaled(side, spacing), y: 0, z: foot },
          { x: scaled(side, spacing), y: top, z: foot },
          colors.stand,
          false,
        ),
      ),
      rodPart<Dimension>(
        "crossbar",
        thick,
        { x: scaled(-1, spacing), y: middle, z: foot },
        { x: spacing, y: middle, z: foot },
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
    connections.push(
      placeAt<Dimension>("ledge", { y: low }, { y: "max", z: "min" }),
    );
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: form.name,
    draw: numbers === null ? draw : {
      ...draw,
      distinctLabels: [{ path: ["form", "numbers", "order"], values: numbers.order }],
    },
    parts,
    repeats,
    // Begin the circular repeat only after the compiler admits a complete set of pairs.
    groups: sectorsByColor.length === 0 ? [] : [{
      index: "sector",
      count: {
        name: "sectors", value: sectors, least: 2, multipleOf: 2,
        reason: "Two colours alternate round a ring.",
      },
      atFirst: {
        parts: sectorsByColor,
        connections: sectorConnections,
        repeats: [{
          parts: sectorsByColor.map(({ id }) => id),
          at: { part: null, offset: onFace, turn: { x: 90 } },
          course: { type: "circle" },
          count: quotient<Dimension>(sectors, 2),
        }],
      },
    }],
    // The crossbar ends in the legs' axes, and the back leg in the crossbar's.
    fits: stand === null
      ? []
      : [{ parts: ["legLeft", "legRight", "crossbar", "legBack"], depth: scaled(scaled<Dimension>(0.5, stand.thick), width) }],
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
