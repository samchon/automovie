# src/templates/network/AutoMovieEnvironmentNetwork.ts#AutoMovieEnvironmentNetwork.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/templates/declareNetwork.ts` calls only public `Space.compose`. Its helper `src/internal/primitives/declareSpace.ts` adds the space tag. The network keeps the id, supplies an empty direct placement list and assigns the ordered nodes to `children`. Each child's name, space, frame or placement relation, seed, values, bindings, scale, ride and keyed repetitions stay on that declaration. The compiler expands occurrences and applies replacements.

Each link retains its id, literal `from` and `to` paths, direction, support, reach, control path, width, height and duration. Omitted direction and support allow travel both ways on a floor. Omitted duration supplies no travel time. The template leaves the endpoint distance, available section, active state and route choice to the compiler. It never removes a link for a missing port. The case `WorkLine.compose and Network.compose follow station edits and retain independent links` in `src/internal/test/editedSpaces.test.ts` adds, removes and reorders nodes, replaces one node and reads an unknown port reported while the other link stays. `src/internal/test/matrix/modifiers.test.ts` checks route lengths under turns.

In earlier checks replacing a node preserved the independent link. The compiler reported the unknown port.

`Network.compose routes the load by width, headroom and direction through the named ports` in `src/internal/test/catalogCoverage.test.ts` sends a 0.75 m by 2 m load through `environment.linkRoute`. It takes the 4 m one-way link at exact clearance and the 5 m two-link return. Reducing width to 0.625 m or headroom to 1.875 m sends the load along the detour. Removing that detour yields the measured shortfall and a disconnected reverse route. Fresh and restored compiles agree.

Earlier checks passed for routing, station edits, independent links, detour restoration, the load and the base catalog case.

`src/internal/templates/declareWorkLine.ts` supplies the station port names and forward links through `Network.compose`. Earlier cases in `src/internal/test/relations.test.ts` passed for load and landmark placement. Through `AutoMovieCompiler.environment.compile`, Geometry's `src/internal/environment-runtime/readEnvironmentSpace.ts` supplies the resolved endpoints. `environment.routeGraph` exposes the direction and duration. `environment.linkRoute` delegates clearance and route choice to `planLinkRoute.ts`. The full network and work-line checks and independent review of the same revision remain open.

The old missing-port check in `src/internal/test/editedSpaces.test.ts` accepted any error under `links` and counted the surviving links. The revised check requires one placement finding at `links.fault.from` and compares both directions, placements and drawing ids against the network without the faulty link. This comparison needs execution.

The width detour alone cannot establish control isolation. Environments still needs evidence that closing one copy's control blocks that crossing and leaves its sibling usable.

In Geometry, `resolvePartSpace.ts` scopes `control` with the child keys. `environmentLayout.ts` resolves the fixture or the final control name on its owner and attaches the fixture id to the permitted arcs. The earlier `planLinkRoute.ts` read the static sections alone. The catalog's direct-link closure removes that declaration. It cannot prove a retained link rejects a load when its control closes. In the revised `installEnvironment.ts`, the routing query associates a closed connector with its resolved fixture. It reads an occupied open stop for a carrier, measured clearance for an installed leaf and the addressed joint state relative to home for a bare control. The planner uses the availability of that occurrence when selecting links. The public graph can still contain a closed directed arc. Supply `environment.pose` with the placement's full child path, the state keyed by model joint id and the sample time. Request both directions and the independent path through `environment.linkRoute` on the returned snapshot. The control path identifies the published control, while the pose addresses its owning occurrence. No result for this state change has been recorded.

- satisfied: false
