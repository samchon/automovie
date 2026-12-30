import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { declareDeviceGrips } from "./declareDeviceGrips";
import { deviceOutline } from "./deviceOutline";
import { remoteKeyField } from "./remoteKeyField";

/**
 * A case with a front plate whose round keys press into it: one large button and
 * a block of smaller keys under it, all flush with the front.
 */
export function declareRemote(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  build: AutoMovieArchetypeRemote.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeRemote.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRemote.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const { button, keys } = build;
  const face = scaled(0.5, thickness);
  const middle = scaled(0.5, height);
  const travel = scaled(build.travel, thickness);
  const plate = scaled(build.face, thickness);
  // Room for the stroke is left between a cap and the case behind it.
  const cap = difference(plate, scaled(build.room, travel));
  type Scope = Dimension | IAutoMovieCountedGroup.Index;
  const field = remoteKeyField<Dimension>(keys, width, height);
  const buttonY = scaled<Dimension>(button.y, height);
  const top = (id: string, diameter: number, color: string) =>
    roundPart<Dimension>(
      `${id}Cap`,
      scaled(scaled<never>(0.5, scaled<never>(build.cap, diameter)), width),
      cap,
      color,
    );
  const press = <Id extends string>(id: Id) => ({
    id,
    kind: "slider" as const,
    axis: PRESSED,
    label: "button" as const,
    at: {
      part: `${id}Cap`,
      align: { y: "max" as const },
      axes: "model" as const,
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
    },
    travel,
    carries: [`${id}Cap`],
    rides: null,
  });
  return {
    ...header,
    name: "remote control",
    parts: [
      extrudedPart(
        "body",
        deviceOutline(build.corner),
        scaled(difference<never>(1, build.face), thickness),
        colors.case,
      ),
      extrudedPart(
        "facePlate",
        deviceOutline(build.corner),
        plate,
        colors.face,
        [circleOutline<Dimension>(scaled(scaled<never>(0.5, button.diameter), width), {
          x: 0, y: difference(buttonY, middle),
        })],
      ),
      top("button", button.diameter, colors.button),
    ],
    connections: [
      placeAt("body", { y: middle, z: scaled(-0.5, plate) }),
      placeAt("facePlate", { y: middle, z: difference(face, scaled(0.5, plate)) }),
      placeAt<Dimension>("buttonCap", { x: 0, y: buttonY, z: face }, { y: "max" }, { x: 90 }),
    ],
    joints: [press("button")],
    groups: [{
      count: field.rows,
      index: "row",
      each: {
        groups: [{
          count: field.columns,
          index: "column",
          each: {
            holes: {
              facePlate: [circleOutline<Scope>(scaled(scaled<never>(0.5, keys.diameter), width), {
                x: field.x, y: difference<Scope>(field.y, middle),
              })],
            },
            parts: [top(field.id, keys.diameter, colors.key)],
            connections: [placeAt<Scope>(
              `${field.id}Cap`, { x: field.x, y: field.y, z: face }, { y: "max" }, { x: 90 },
            )],
            joints: [press(field.id)],
          },
        }],
      },
    }],
    sites: touching(declareDeviceGrips(build.hold)),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = AutoMovieArchetypeRemote.Dimension;
