import type { IAutoMovieServiceNetwork, IAutoMovieServiceSystem } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireSystem } from "./requireSystem";

const system = (id: string, capacity: number): IAutoMovieServiceSystem => ({
  id,
  discipline: "plumbing",
  medium: "cold-water",
  unit: "cubic-meter-per-second",
  flow: "from-root",
  root: "main",
  capacity,
});
const network: IAutoMovieServiceNetwork = {
  version: 1,
  id: "network",
  units: "meter",
  environment: "building",
  systems: [system("cold", 1), system("hot", 2), system("cold", 3)],
  nodes: [],
  segments: [],
  penetrations: [],
  zones: [],
};

test("finds the first system with the id", () => {
  assert.equal(requireSystem(network, "hot").capacity, 2);
  assert.equal(requireSystem(network, "cold").capacity, 1);
});

test("refuses an unknown id, naming the network and the id", () => {
  assert.throws(() => requireSystem(network, "gas"), {
    message: 'service network "network" has no system "gas"',
  });
});
