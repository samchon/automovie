# Prepare spatial queries

Compare direct evaluation with preparation using the number of probes and the cost of building and storing the query. Share each prepared spatial, loft, winding or skin query across probes in the request while its dependencies remain unchanged.

When only coordinates change, refit each writable mesh hierarchy in place. Keep original triangle ordinals so witnesses still identify their source faces.

[Prune candidates](../../../../../.agents/skills/optimization/solving.md#search) only when an outward-rounded bound excludes them from the result, including ties. Resolve ties in [declared order](../../../../../.agents/skills/optimization/work.md#order).

Measure separation to the consumer's tolerance. Return a witness point on each surface.
