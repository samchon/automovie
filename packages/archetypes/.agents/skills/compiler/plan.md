# Execution plan

Describe calculations before running them. Expose each result's input fields, prerequisites and branch conditions through nested assemblies. Split independently changing outputs. Keep coupled solves and ordered reductions intact.

## Select work

1. Validate references and cycles across the selected layout before pruning. Identify each result by occurrence and role. A part and a contact can share a name.
2. Trace requested results, mandatory checks and observable effects back to their inputs. Evaluate branch-specific inputs only after selecting that branch.
3. Record the earliest stage with all inputs for each calculation. Share the immutable layout order across instances. Bind dimensions and seeded choices per instance. Reject a pose input used as a layout constant.
4. Evaluate producers before consumers. Share equal pure work under identical bindings and guards. Preserve operand order, live reads, writes and ordered findings at each occurrence.

## Reuse prepared inputs

Pass prepared results directly to their consumers. For a wheel, reuse the local axle centre for the joint and tyre. Apply suspension travel to placement alone. Prepare a stationary wearer once for all its section cuts and once for all its contact queries. Query the contacts again as the cloth moves. Defer display tessellation until a request or check reads the displayed surface.

Make the plan readable enough to compare stages, dependencies and reasons for keeping or skipping work against [actual execution](../verification/cost.md).
