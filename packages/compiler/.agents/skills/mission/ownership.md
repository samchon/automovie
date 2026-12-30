# Ownership and exclusions

When assigning compiler work from declaration guidance, include the implementation packages whose queries the SDK installs. Limit `@automovie/compiler` itself to orchestration and reuse.

- Make each service work for every declaration its input type permits.
- Keep query wiring, demand planning and prepared-reader bindings in the SDK.
- Let the SDK manage sessions, the dependency-tracked database, cross-request stores and archive integrity.
- Keep session, store and orchestration workarounds out of implementation packages.

Assign each calculation by what it decides. Keep mass calculations in Geometry even when they only multiply density by volume.

| Package | Responsibility |
| --- | --- |
| `@automovie/interface` | Authoring AST, shared data contracts, findings and shared query registration and read types |
| `@automovie/geometry` | Shared math and sampling, shapes, model and space assembly, mass properties, static support loads and spatial queries |
| `@automovie/physics` | Continuous clearance, contact mechanics, physical durations and cord, sheet, particle, fluid and rigid-body laws |
| `@automovie/kinematics` | Rig construction, forward kinematics, motion compilation and scheduling, staging playback, validity of motion after edits and motion audits |
| `@automovie/film` | Edit clocks, framing, visibility, lighting, sound mix, loudness and take admission |
| `@automovie/human` | Human figure modeling and anatomical laws |

## Missing capabilities

Trace the intended declaration through its public builder, SDK request and readers. Identify the affected caller, inputs, units, expected result and findings. For inspection alone, report the gap and its owner without editing.

For an authorized repair, request any missing operation from its owner immediately and [continue independent work](../../../../../.agents/skills/development/workflow.md#no-waiting).

1. Reuse existing public builders. If only a builder is missing, expose the existing relation through its declaration package. Extend the [shared contract](../../../../interface/.agents/skills/types/admission.md) only when it cannot express the intent.
2. For missing behavior, implement the general law at its owner. Reuse existing laws and correct missing bindings through [registration](registration.md), [planning](planning.md) and the affected readers. Never substitute a local calculation, table, constant or option in a builder, SDK query or reader.
3. As each public operation becomes available, migrate the blocked builders and all affected production consumers in scope, including the production that exposed the gap. Remove their workarounds. For consumers outside the assignment, route the required migration to the owner and keep it open.
4. After the full production change, migrate all test callers and fixtures in the [test-writing step](../../../../../.agents/skills/development/workflow.md).
5. In [verification](../verification/SKILL.md), demonstrate the requested outcome through the original public consumer and unrelated declarations. Check the delivered values and ordered findings.

Until the law is available, preserve the intended inputs and return the best available result with the missing capability identified. Never close the gap on a declaration, unused API, finding or evidence statement alone.
