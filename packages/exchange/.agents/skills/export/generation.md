# Generation lifetime

Transfer ownership of the [acquired generation](../../../docs/export.md#supply-a-generation) from admission to the prepared export. Release it exactly once on disposal or before returning a failure or completed delivery.

Consume each borrowed sample before the next read. Copy only values that must survive that read.
