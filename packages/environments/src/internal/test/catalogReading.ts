import type {
  IAutoMovieEnvironmentContent,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import { requireFixture } from "../../executable/cases/requireFixture";

type Subject = IAutoMovieEnvironmentContent | IAutoMovieEnvironmentDeclaration | IAutoMoviePartSpace;

export function catalogReading(
  owner: AutoMovieCompiler,
  subject: Subject,
  option?: string,
): readonly unknown[] {
  const api = owner.environment;
  const declaration: IAutoMovieEnvironmentDeclaration = subject.type === "environment"
    ? subject
    : subject.type === "space"
      ? { type: "environment", id: "site", entries: [], space: subject }
      : { type: "environment", id: "site", seed: 5, entries: [{ type: "place", id: "unit", content: subject }] };
  if (option === "absent") {
    const result = api.compile(declaration);
    assert.ok(result.value);
    assert.deepEqual(result.warnings ?? [], []);
    return [
      result.success ? [] : result.errors.map(({ kind, segments, value }) => [kind, segments, value]),
      result.value.placements.map(({ path }) => path),
    ];
  }
  const finding = option === "borders" ? /missing neighbor "pier"/
    : option === "hollows" ? /^Unknown hollowing region \["cellar"\]$/
    : option === "footing" ? /degrees of slope/
    : option === "keepClear" ? /area "exit"/
    : option === "passage" ? /no site "absent"/
    : option === "sights" ? /privacy.*share/
    : option === "couplings" ? /Joint "absent".*is not there/
    : option === "openings" && subject.type === "environment" ? /missing-slab/
    : undefined;
  if (finding) {
    const result = api.compile({
      ...declaration,
      entries: [...declaration.entries, {
        type: "place", id: "neighbor",
        content: {
          type: "mass", outline: { type: "rectangle", x: 40, z: 40, width: 1, depth: 1 },
          height: 1, finish: { color: "#aaaaaa" },
        },
      }],
    });
    assert.ok(result.value?.placements.some(({ path }) => path[0] === "neighbor"));
    const environment = result.value!;
    const routes = api.routeGraph(environment);
    const draws = api.display(environment);
    const mapFinding = (item: {
      readonly producer?: string;
      readonly severity?: string;
      readonly kind: string;
      readonly path?: string;
      readonly segments?: readonly (string | number)[];
      readonly value?: unknown;
      readonly reason?: string;
      readonly expected?: unknown;
      readonly fix?: string;
      readonly sources?: readonly unknown[];
      readonly iterations?: readonly number[];
      readonly causes?: readonly unknown[];
    }) => ({
      producer: item.producer,
      severity: item.severity,
      kind: item.kind,
      path: item.path,
      segments: item.segments,
      value: item.value,
      reason: item.reason,
      expected: item.expected,
      fix: item.fix,
      sources: item.sources,
      iterations: item.iterations,
      causes: item.causes,
    });
    const compileFindings = [
      ...(result.success ? [] : result.errors),
      ...(result.warnings ?? []),
    ].map(mapFinding);
    const routeFindings = [
      ...(routes.success ? [] : routes.errors),
      ...(routes.warnings ?? []),
    ].map(mapFinding);
    const drawFindings = [
      ...(draws.success ? [] : draws.errors),
      ...(draws.warnings ?? []),
    ].map(mapFinding);
    const entry = {
      findings: compileFindings,
      placements: environment.placements.map(({ id, path, iterations }) => ({ id, path, iterations })),
      routes: {
        links: routes.value ? routes.value.links.map(({ connectorId, from, to }) => ({ connectorId, from, to })) : null,
        findings: routeFindings,
      },
      draws: {
        placements: draws.value ? draws.value.map(({ placement }) => placement) : null,
        findings: drawFindings,
      },
    };
    if (result.success) return [entry];
    assert.ok(compileFindings.some(({ segments, reason }) =>
      (option === "keepClear" ? segments?.slice(-2).join("/") === "pieces/stand" :
        option !== undefined && segments?.includes(option)) && finding.test(reason ?? "")), JSON.stringify(compileFindings));
    return [entry];
  }
  const environment = requireFixture(api.compile(declaration));
  const positions = environment.placements.map(({ path, frame, bounds }) => ({ path, frame, bounds }));
  const identities = () => environment.placements.map(({ path }) => path);
  const geometry = positions.map(({ frame, bounds }) => ({ frame, bounds }));
  const routes = () => requireFixture(api.routeGraph(environment)).links;
  const instances = () => requireFixture(api.instances(environment)).map(({ transforms }) => transforms);
  const materials = () => requireFixture(api.display(environment)).map(({ model }) =>
    model.materials.map(({ baseColor, roughness, metallic }) => ({ baseColor, roughness, metallic })));
  switch (option) {
    case undefined:
      return positions;
    case "children": case "places": case "entries": case "host":
    case "train": case "id": case "pieces": case "rows": case "call": case "liftId":
      return identities();
    case "space":
      return subject.type === "object" ? environment.spaces.map(({ path }) => path) : identities();
    case "layout":
      return identities();
    case "terrainId": case "buildingId":
      return [...environment.spaces.map(({ path }) => path), ...identities()];
    case "stations":
      return requireFixture(api.anchors(environment)).map(({ path, frame }) => ({ path, frame }));
    case "frame": case "overrides": case "runs": case "clear": case "level":
      return geometry;
    case "choices":
      return identities();
    case "bindings": case "values": case "draw":
      return positions.filter(({ path }) => path[0] === "start").map(({ frame }) => frame.position.y);
    case "ports":
      return positions.filter(({ path }) => path[0] === "load").map(({ frame }) => frame.position.x);
    case "anchors": case "amenities": case "paths":
      return requireFixture(api.anchors(environment)).map(({ path, frame }) => ({ path, frame }));
    case "grounds":
      return environment.spaces.flatMap(({ id }) =>
        requireFixture(api.walkable({ environment, spaceId: id, agent: { radius: 0, height: 0 } })).regions);
    case "placement":
      return requireFixture(api.props(environment)).map(({ placement }) => placement);
    case "prop": case "modelRef":
      return requireFixture(api.props(environment)).map(({ modelRef }) => modelRef);
    case "scale": case "varied": case "plantings":
      return instances();
    case "seed":
      return subject.type === "space" && subject.draw
        ? positions.filter(({ path }) => path[0] === "start").map(({ frame }) => frame.position.y)
        : instances();
    case "direction": case "over": case "clearHeight": case "support":
      return routes().map(({ from, to, sections }) => [
        from, to, sections.map(({ points, height, support }) => [points, height, support]),
      ]);
    case "finish": case "floor": case "stated": case "regions":
      return materials();
    case "pads": case "water": case "streams": case "holes":
    case "stairs": case "roofs": case "casing": case "sections": case "segments":
      return requireFixture(api.display(environment)).map(({ model }) => model.parts.map(({ geometry }) => geometry));
    case "stops":
      return geometry;
    case "width": case "height": case "cut":
      return requireFixture(api.spaceLayers(environment)).flatMap((layer) =>
        layer.openings.map(({ profile }) => profile?.outline));
    case "layoutId":
      return [declaration.space?.layout?.id, geometry];
    case "weight":
      return instances().flatMap((set) => set.map(({ prototype }) => prototype));
    case "lightSets":
      return requireFixture(api.lightSets(environment)).map(({ id }) => id);
    case "links":
      return routes().map(({ from, to, length }) => [from, to, length]);
    case "openings":
      return requireFixture(api.spaceLayers(environment)).flatMap((layer) =>
        layer.openings.map(({ profile }) => profile?.outline));
    case "ways":
      return subject.type === "space"
        ? positions.filter(({ path }) => path[0] === "truck").map(({ frame }) => frame.position)
        : routes().map(({ length }) => length);
    case "location": {
      // Source locations are deliberately absent from physical identity. Make
      // admission fail at the authored node and read the diagnostic source.
      const invalid = <T extends object>(node: T) => ({ ...node, payload: Symbol("invalid") });
      const space = declaration.space;
      const request = !space ? invalid(declaration) : {
        ...declaration,
        space: !space.layout && space.places.length === 1
          ? { ...space, places: space.places.map(invalid) }
          : space.openings?.length === 1 && !space.places.length
            ? { ...space, openings: space.openings.map(invalid) }
            : invalid(space),
      };
      const result = api.compile(request);
      assert.ok(!result.success);
      const faults = result.errors.filter(({ kind, path }) => kind === "unsupported" && path.endsWith(".payload"));
      assert.equal(faults.length, 1, JSON.stringify(result.errors));
      return [faults[0]!.sources, geometry];
    }
    // Staging and film read these declarations. Check the exact handoff
    // separately from the invariant rest geometry.
    case "minimumViewingDistance":
      assert.equal(subject.type, "object");
      return [subject.minimumViewingDistance, geometry];
    case "northBearingDeg":
      return [declaration.northBearingDeg, geometry];
    case "controlLimits":
      return [subject.type === "space" ? subject.controlLimits : declaration.controlLimits, geometry];
    case "axes":
      // A composed space owns its axes. The site, structure and ground templates give theirs to the layout.
      return [subject.type === "space" ? subject.axes ?? subject.layout?.axes : declaration.axes, geometry];
    default:
      assert.fail("No catalog reader for " + option);
  }
}
