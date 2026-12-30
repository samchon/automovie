# Compute in binary64

Follow the [deterministic arithmetic rules](../../../../../.agents/skills/development/implementation.md#determinism) for declarations, stored records, meshes and poses.

Rescale lengths by a power of two before multiplying if the product could overflow or underflow.

If the scaled values cannot represent a ratio, report the failure. Never substitute a rounded zero.
