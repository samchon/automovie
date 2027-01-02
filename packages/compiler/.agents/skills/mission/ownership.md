# Ownership and exclusions

Give `@automovie/compiler` its own [optimization algorithms](planning.md) for demand analysis, pass selection, shared work and incremental compilation. Assign each selected domain operation to its owning engine. Require the engine to choose the [least work](../../../../../.agents/skills/optimization/work.md#method) within that operation too.

- Make every compiler service, helper, table and branch work for any declaration its input type permits. Never add subject-specific knowledge or exceptions.
- Keep query wiring, demand planning, sessions, the dependency-tracked database, cross-request stores, archive integrity and prepared-reader bindings in the SDK. Never put them in implementation packages.

Assign each calculation by what it decides, even a single arithmetic step.

| Package | Responsibility |
| --- | --- |
| `@automovie/interface` | Authoring AST, shared data contracts, findings and shared query registration and read types |
| `@automovie/geometry` | Shared math and sampling, shapes, model and space assembly, mass properties, static support loads and static spatial queries |
| `@automovie/physics` | Continuous clearance, contact mechanics, physical durations and cord, sheet, particle, fluid and rigid-body laws |
| `@automovie/kinematics` | Rig construction, forward kinematics, motion compilation and scheduling, staging playback, validity of motion after edits and motion audits |
| `@automovie/film` | Edit clocks, framing, visibility, lighting, sound mix, loudness, take admission and delivery planning |
| `@automovie/human` | Human figure modeling and anatomical laws |

## Missing capabilities

Trace the intended declaration through its public builder, SDK request and readers to identify the affected caller, inputs, units, expected result and findings.

1. Reuse existing builders, expose an existing relation through its declaration package if only a builder is missing, or extend the [shared contract](../../../../interface/.agents/skills/types/admission.md) only when it cannot express the intent.
2. Implement missing behavior as a general law at its owner and wire it through [registration](registration.md), [planning](planning.md) and affected readers, without local calculations, tables, constants or options in builders, SDK queries or readers.
3. Migrate blocked builders and affected production consumers in scope, including the triggering production, removing workarounds; route out-of-scope consumer migrations to their owners.
4. Verify the delivered values and ordered findings through the original public consumer and unrelated declarations.

Until the law exists, preserve the intended inputs and return the best available result identifying the missing capability. Never close the gap on a declaration, unused API, finding or evidence statement alone.
