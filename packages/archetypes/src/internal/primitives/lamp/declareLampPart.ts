import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartOutput,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import type { AutoMovieArchetypeLamp } from "../../../primitives/media/AutoMovieArchetypeLamp";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** One channel drives the glow of the body and its light alike, each resting at zero. */
export function declareLampPart({
  body,
  light,
  channels,
}: AutoMovieArchetypeLamp.IInput): IAutoMoviePartAssembly {
  const entries: readonly (readonly [string, IAutoMovieModelDeclaration.IExpression<string>])[] =
    channels === undefined ? [["lit", 1]] : Object.entries(channels);
  const rigChannels: IAutoMovieRigChannel[] = [];
  const controls: Record<string, { readonly channel: string }> = {};
  const outputs: IAutoMoviePartOutput[] = [];
  for (const [channel, factor] of entries) {
    rigChannels.push({
      id: channel,
      unit: "share",
      range: { least: 0, most: 1 },
      rest: 0,
    });
    controls[channel] = { channel };
    outputs.push({
      channel,
      factor,
      rest: 0,
      to: { type: "look", part: "body", property: "emission" },
    });
    if (light !== undefined) {
      outputs.push({
        channel,
        factor,
        rest: 0,
        to: { type: "light", light: "light", property: "emission" },
      });
    }
  }
  const ports = Object.fromEntries(
    Object.keys(body.ports).map((name) => [name, AutoMovieArchetypePart.ref("body", name)]),
  );
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports,
    controls,
    rig: { channels: rigChannels },
    outputs,
    ...(light === undefined ? {} : {
      lights: { light: { ...light, at: AutoMovieArchetypePart.ref("body", light.at) } },
    }),
  });
}
