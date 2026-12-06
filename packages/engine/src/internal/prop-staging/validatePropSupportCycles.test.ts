import type {
  IAutoMoviePropRelation,
  IAutoMoviePropSpec,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { validatePropSupportCycles } from "./validatePropSupportCycles";

test("reports only closing contact relations in declaration-order traversal", () => {
  const props: IAutoMoviePropSpec[] = [
    prop("base", [contact("on-support", "leg"), contact("attached", "missing")]),
    prop("duplicate", [contact("on-support", "isolated")]),
    prop("leg", [contact("attached", "brace")]),
    prop("brace", [
      contact("suspended", "base"),
      contact("on-support", "leg"),
      contact("attached", "brace"),
    ]),
    prop("duplicate", [contact("suspended", "isolated")]),
    prop("isolated", [
      contact("attached", "duplicate"),
      contact("on-support", "brace"),
    ]),
    prop("hanger", [contact("suspended", "beam")]),
    prop("beam", [contact("attached", "hanger")]),
  ];
  const findings: Parameters<IAutoMovieViolationAppendSink["push"]>[] = [];
  validatePropSupportCycles(props, {
    push: (...finding) => {
      findings.push(finding);
    },
  });

  assert.deepEqual(findings, [
    [
      "type",
      "$input.props[3].placement.relations[0].target.prop",
      'prop contact relation forms a cycle through "base"',
      "base",
    ],
    [
      "type",
      "$input.props[3].placement.relations[1].target.prop",
      'prop contact relation forms a cycle through "leg"',
      "leg",
    ],
    [
      "type",
      "$input.props[7].placement.relations[0].target.prop",
      'prop contact relation forms a cycle through "hanger"',
      "hanger",
    ],
  ]);
});

function contact(
  kind: IAutoMoviePropRelation["kind"],
  prop: string,
): IAutoMoviePropRelation {
  return { kind, target: { kind: "prop-affordance", prop, affordance: "joint" } };
}

function prop(
  node: string,
  relations: IAutoMoviePropRelation[],
): IAutoMoviePropSpec {
  return {
    node,
    model: {
      id: node,
      name: null,
      origin: "generated",
      parts: [],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    },
    articulation: null,
    placement: { relations, footprint: null, clearance: [] },
  };
}
