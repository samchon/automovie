import type { IAutoMovieServiceEnvelopeObstructions } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceEnvelopeObstructions } from "./serviceEnvelopeObstructions";

const node = (id: string, x: number, maintenance: boolean) => ({
  id,
  position: { x, y: 0, z: 0 },
  maintenance: maintenance ? { min: { x: -0.5, y: 0, z: -0.5 }, max: { x: 0.5, y: 2, z: 0.5 } } : null,
});

void test("lists the nodes whose maintenance envelope the bounds overlap", (): void => {
  const props = {
    network: { nodes: [node("boiler", 0, true), node("tank", 10, true), node("valve", 0, false)] },
    bounds: { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 1, z: 1 } },
  } as unknown as IAutoMovieServiceEnvelopeObstructions.IProps;
  assert.deepEqual(serviceEnvelopeObstructions(props), ["boiler"]);
});
